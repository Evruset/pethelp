import type { PoolClient } from 'pg';
import { DomainErrors } from '../common/domain-error';

type SlotAlias = 'slot' | 's' | 'candidate' | 'available_slot';

// Wall time is monotone except during a backward clock change. Only in that
// case do we need to check the intervening local minutes as well as the endpoints.
function withinInterval(slot: SlotAlias, rule: 'hours' | 'special'): string {
  const start = `(${slot}.starts_at AT TIME ZONE clinic.timezone)`;
  const lastInstant = `(${slot}.ends_at - interval '1 microsecond')`;
  const end = `(${lastInstant} AT TIME ZONE clinic.timezone)`;
  return `${start} >= local_time.slot_date + ${rule}.opens_at
    AND ${end} < local_time.slot_date + ${rule}.closes_at
    AND CASE WHEN ${end} - ${start} < ${lastInstant} - ${slot}.starts_at THEN
      NOT EXISTS (
        SELECT 1 FROM generate_series(date_trunc('minute', ${slot}.starts_at, 'UTC'), ${lastInstant}, interval '1 minute') AS tick(instant)
        WHERE (tick.instant AT TIME ZONE clinic.timezone) < local_time.slot_date + ${rule}.opens_at
           OR (tick.instant AT TIME ZONE clinic.timezone) >= local_time.slot_date + ${rule}.closes_at
      )
    ELSE true END`;
}

function withinHours(slot: SlotAlias): string {
  return `hours.active AND hours.weekday = EXTRACT(DOW FROM local_time.slot_date)::integer
    AND ${withinInterval(slot, 'hours')}`;
}

export type WorkingDay = { weekday: number; opensAt: string | null; closesAt: string | null; active: boolean };
export type StaffAdjustments = {
  breakTime: { start: string; end: string } | null;
  exceptions: { date: string; opensAt: string | null; closesAt: string | null; reason: string }[];
};

// The same proposed intervals drive the read-only preview and reservation guard.
const proposedSchedule = `
  proposed_week AS (
    SELECT weekday, "opensAt" AS opens_at, "closesAt" AS closes_at, active
    FROM jsonb_to_recordset($3::jsonb->'days') AS day(weekday integer, "opensAt" time, "closesAt" time, active boolean)
  ), proposed_break AS (
    SELECT ($3::jsonb #>> '{adjustments,breakTime,start}')::time AS break_start,
           ($3::jsonb #>> '{adjustments,breakTime,end}')::time AS break_end
  ), proposed_dates AS (
    SELECT date AS local_date, "opensAt" AS opens_at, "closesAt" AS closes_at
    FROM jsonb_to_recordset($3::jsonb #> '{adjustments,exceptions}') AS entry(date date, "opensAt" time, "closesAt" time)
  )`;

function duringBreak(slot: SlotAlias): string {
  const start = `(${slot}.starts_at AT TIME ZONE clinic.timezone)`;
  const last = `(${slot}.ends_at - interval '1 microsecond')`;
  const end = `(${last} AT TIME ZONE clinic.timezone)`;
  // Crossing either clock change can skip or repeat a break. Test actual instants then.
  return `rules.break_start IS NOT NULL AND CASE
    WHEN ${start}::date <> ${end}::date OR ${end} - ${start} <> ${last} - ${slot}.starts_at THEN EXISTS (
      SELECT 1 FROM generate_series(date_trunc('minute', ${slot}.starts_at, 'UTC'), ${last}, interval '1 minute') tick(instant)
      WHERE (tick.instant AT TIME ZONE clinic.timezone)::time >= rules.break_start
        AND (tick.instant AT TIME ZONE clinic.timezone)::time < rules.break_end
    )
    ELSE ${start} < local_time.slot_date + rules.break_end AND ${end} >= local_time.slot_date + rules.break_start
    END`;
}

function outsideStaffHours(slot: SlotAlias, draft?: { days?: WorkingDay[]; adjustments?: StaffAdjustments }): string {
  const proposed = !!draft?.adjustments;
  const outsideWeek = !draft?.days
    ? outsideHours('staff_working_hours', 'staff_id', `${slot}.staff_id`, slot)
    : `NOT EXISTS (SELECT 1 FROM proposed_week hours WHERE ${withinHours(slot)})`;
  return `EXISTS (
    SELECT 1 FROM ${proposed ? 'proposed_break' : 'clinic_schema.clinic_staff'} rules
    LEFT JOIN ${proposed ? 'proposed_dates' : 'clinic_schema.staff_schedule_exceptions'} special
      ON special.local_date BETWEEN local_time.slot_date AND
        ((${slot}.ends_at - interval '1 microsecond') AT TIME ZONE clinic.timezone)::date
        ${proposed ? '' : 'AND special.staff_id = rules.id'}
    WHERE ${proposed ? 'true' : `rules.id = ${slot}.staff_id`} AND (
      CASE WHEN special.local_date IS NOT NULL
        THEN special.opens_at IS NULL OR NOT (${withinInterval(slot, 'special')})
        ELSE ${outsideWeek} END
      OR (${duringBreak(slot)})
    )
  )`;
}

function outsideHours(table: 'location_working_hours' | 'staff_working_hours', key: 'clinic_location_id' | 'staff_id', owner: string, slot: SlotAlias): string {
  return `(EXISTS (SELECT 1 FROM clinic_schema.${table} hours WHERE hours.${key} = ${owner})
    AND NOT EXISTS (
      SELECT 1 FROM clinic_schema.${table} hours
      WHERE hours.${key} = ${owner} AND ${withinHours(slot)}
    ))`;
}

function slotOutsideWorkingHours(slot: SlotAlias, includeStaff: boolean): string {
  return `EXISTS (
    SELECT 1 FROM clinic_schema.clinic_locations location
    JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id
    CROSS JOIN LATERAL (
      SELECT (${slot}.starts_at AT TIME ZONE clinic.timezone)::date AS slot_date
    ) local_time
    WHERE location.id = ${slot}.clinic_location_id AND (
      ${outsideHours('location_working_hours', 'clinic_location_id', `${slot}.clinic_location_id`, slot)}
      ${includeStaff ? `OR ${outsideStaffHours(slot)}` : ''}
    )
  )`;
}

function linkedPhysicianOverlap(slot: SlotAlias): string {
  return `EXISTS (
    SELECT 1 FROM clinic_schema.clinic_staff assigned
    JOIN clinic_schema.clinic_staff other_staff
      ON other_staff.employee_id = assigned.employee_id AND other_staff.id <> assigned.id
    JOIN clinic_schema.appointment_slots other ON other.staff_id = other_staff.id
    WHERE assigned.id = ${slot}.staff_id
      AND other.starts_at < ${slot}.ends_at AND other.ends_at > ${slot}.starts_at
      AND (other.state = 'OPEN' OR other.held_count > 0 OR other.booked_count > 0)
  )`;
}

export function slotBlockedBySchedule(slot: SlotAlias): string {
  return blockedBySchedule(slot, true);
}

function blockedBySchedule(slot: SlotAlias, includeStaff: boolean): string {
  return `(
    EXISTS (
      SELECT 1 FROM clinic_schema.schedule_periods period
      WHERE period.clinic_location_id = ${slot}.clinic_location_id AND period.active
        AND period.starts_at < ${slot}.ends_at AND period.ends_at > ${slot}.starts_at
        AND (period.staff_id IS NULL OR period.staff_id = ${slot}.staff_id)
        AND (
          (period.period_type = 'BLACKOUT' AND (period.resource_id IS NULL OR period.resource_id = ${slot}.resource_id))
          OR (period.period_type = 'VACATION' AND period.staff_id IS NOT NULL)
        )
    )
    OR ${slotOutsideWorkingHours(slot, includeStaff)}
    OR ((${slot}.staff_id IS NOT NULL OR ${slot}.resource_id IS NOT NULL OR ${slot}.doctor_id IS NOT NULL) AND (
      ${slot}.capacity <> 1 OR EXISTS (
        SELECT 1 FROM clinic_schema.appointment_slots other
        WHERE other.clinic_location_id = ${slot}.clinic_location_id
          AND other.id IS DISTINCT FROM ${slot}.id
          AND (other.staff_id = ${slot}.staff_id OR other.resource_id = ${slot}.resource_id OR other.doctor_id = ${slot}.doctor_id)
          AND other.starts_at < ${slot}.ends_at AND other.ends_at > ${slot}.starts_at
          AND (other.state = 'OPEN' OR other.held_count > 0 OR other.booked_count > 0)
      ) OR ${linkedPhysicianOverlap(slot)}
    ))
  )`;
}

// Staff hours are evaluated twice, all other constraints only once. No owner or hold data leaves this query.
export async function previewStaffSlots(
  client: PoolClient, locationId: string, staffId: string, date: string,
  draft?: { days?: WorkingDay[]; adjustments: StaffAdjustments },
) {
  const result = await client.query<{
    serviceId: string; startsAt: Date; endsAt: Date; published: boolean; draft: boolean;
  }>(`
    WITH ${proposedSchedule}, candidates AS (
      SELECT slot.service_id AS "serviceId", slot.starts_at AS "startsAt", slot.ends_at AS "endsAt",
        NOT ${outsideStaffHours('slot')} AS published,
        NOT ${outsideStaffHours('slot', draft)} AS draft
      FROM clinic_schema.appointment_slots slot
      JOIN clinic_schema.clinic_locations location ON location.id = slot.clinic_location_id
      JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id
      JOIN clinic_schema.clinic_services service ON service.id = slot.service_id
        AND service.clinic_location_id = location.id AND service.active
      CROSS JOIN LATERAL (SELECT (slot.starts_at AT TIME ZONE clinic.timezone)::date AS slot_date) local_time
      WHERE slot.clinic_location_id = $1 AND slot.staff_id = $2 AND slot.state = 'OPEN'
        AND slot.starts_at > statement_timestamp() AND local_time.slot_date = $4::date
        AND slot.capacity > slot.booked_count + slot.held_count
        AND NOT ${blockedBySchedule('slot', false)}
    )
    SELECT * FROM candidates WHERE published OR draft ORDER BY "startsAt"
  `, [locationId, staffId, JSON.stringify(draft ?? {}), date]);
  return result.rows;
}

export async function lockPhysicianSchedules(client: PoolClient, employeeIds: (string | null)[]): Promise<void> {
  for (const employeeId of [...new Set(employeeIds)].sort()) {
    if (!employeeId) continue;
    const result = await client.query<{ locked: boolean }>(`
      SELECT pg_try_advisory_xact_lock(hashtextextended('physician-schedule:' || $1::uuid::text, 0)) AS locked
    `, [employeeId]);
    if (!result.rows[0].locked) throw DomainErrors.slotLockedRetry();
  }
}

export async function lockAssignedPhysician(client: PoolClient, staffId: string | null | undefined): Promise<void> {
  if (!staffId) return;
  const result = await client.query<{ employee_id: string | null }>(`
    SELECT employee_id FROM clinic_schema.clinic_staff WHERE id = $1::uuid FOR SHARE
  `, [staffId]);
  await lockPhysicianSchedules(client, [result.rows[0]?.employee_id ?? null]);
}

export async function assertLinkedPhysicianHasNoOverlaps(client: PoolClient, staffId: string): Promise<void> {
  const result = await client.query<{ has_overlap: boolean }>(`
    SELECT EXISTS (
      SELECT 1 FROM clinic_schema.appointment_slots slot
      WHERE slot.staff_id = $1::uuid AND slot.ends_at > clock_timestamp()
        AND (slot.state = 'OPEN' OR slot.held_count > 0 OR slot.booked_count > 0)
        AND ${linkedPhysicianOverlap('slot')}
    ) AS has_overlap
  `, [staffId]);
  if (result.rows[0].has_overlap) throw DomainErrors.slotAlreadyTaken();
}

export async function isSlotBlockedBySchedule(client: PoolClient, slotId: string): Promise<boolean> {
  const result = await client.query<{ blocked: boolean }>(`
    SELECT ${slotBlockedBySchedule('slot')} AS blocked
    FROM clinic_schema.appointment_slots slot WHERE slot.id = $1::uuid
  `, [slotId]);
  return result.rows[0].blocked;
}

export async function lockLocationSchedule(client: PoolClient, locationId: string): Promise<void> {
  const result = await client.query<{ locked: boolean }>(`
    SELECT pg_try_advisory_xact_lock(hashtextextended('clinic-schedule:' || $1::uuid::text, 0)) AS locked
  `, [locationId]);
  if (!result.rows[0].locked) throw DomainErrors.slotLockedRetry();
}

export async function assertHoursChangePreservesReservations(
  client: PoolClient, locationId: string, staffId: string | null,
  days: WorkingDay[] | undefined, adjustments?: StaffAdjustments,
): Promise<void> {
  // A reservation predating enforcement may already be outside the edited schedule.
  const alreadyOutside = staffId
    ? outsideStaffHours('slot')
    : outsideHours('location_working_hours', 'clinic_location_id', 'slot.clinic_location_id', 'slot');
  const newlyOutside = staffId
    ? outsideStaffHours('slot', { days, adjustments })
    : `NOT EXISTS (SELECT 1 FROM proposed_week hours WHERE ${withinHours('slot')})`;
  // Lock open slots as well as occupied ones so a hold cannot begin against the old hours.
  const result = await client.query<{ occupied_outside: boolean }>(`
    WITH ${proposedSchedule}, locked AS MATERIALIZED (
      SELECT slot.clinic_location_id, slot.staff_id, slot.starts_at, slot.ends_at, slot.held_count, slot.booked_count
      FROM clinic_schema.appointment_slots slot
      WHERE slot.clinic_location_id = $1::uuid AND ($2::uuid IS NULL OR slot.staff_id = $2::uuid)
        AND slot.ends_at > clock_timestamp()
        AND (slot.state = 'OPEN' OR slot.held_count > 0 OR slot.booked_count > 0)
      ORDER BY slot.id FOR NO KEY UPDATE NOWAIT
    )
    SELECT EXISTS (
      SELECT 1 FROM locked slot
      JOIN clinic_schema.clinic_locations location ON location.id = slot.clinic_location_id
      JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id
      CROSS JOIN LATERAL (SELECT (slot.starts_at AT TIME ZONE clinic.timezone)::date AS slot_date) local_time
      WHERE (slot.held_count > 0 OR slot.booked_count > 0)
        AND NOT ${alreadyOutside}
        AND ${newlyOutside}
    ) AS occupied_outside
  `, [locationId, staffId, JSON.stringify({ days, adjustments })]).catch((error: { code?: string }) => {
    if (error.code === '55P03' || error.code === '57014') throw DomainErrors.slotLockedRetry();
    throw error;
  });
  if (result.rows[0].occupied_outside) throw DomainErrors.schedulePeriodHasActiveBookings();
}
