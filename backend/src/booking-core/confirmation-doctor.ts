import type { PoolClient } from 'pg';
import { DomainErrors } from '../common/domain-error';
import { lockAssignedPhysician, lockLocationSchedule, slotBlockedBySchedule } from './schedule-policy';

// A different doctor must have a bookable window for the exact same visit.
const compatibleWindow = `
  FROM clinic_schema.appointment_slots candidate
  JOIN clinic_schema.clinic_staff doctor ON doctor.id = candidate.staff_id
    AND doctor.clinic_location_id = candidate.clinic_location_id
    AND doctor.role = 'VETERINARIAN' AND doctor.active
  WHERE candidate.clinic_location_id = s.clinic_location_id
    AND candidate.service_id = s.service_id
    AND candidate.specialty_id IS NOT DISTINCT FROM s.specialty_id
    AND candidate.starts_at = s.starts_at AND candidate.ends_at = s.ends_at
    AND candidate.integration_mode = 'LEVEL_C' AND s.integration_mode = 'LEVEL_C'
    AND candidate.staff_id IS DISTINCT FROM s.staff_id
    AND candidate.starts_at > clock_timestamp()
    AND candidate.state = 'OPEN' AND candidate.status = 'AVAILABLE'
    AND candidate.capacity = 1 AND candidate.held_count = 0 AND candidate.booked_count = 0
    AND NOT ${slotBlockedBySchedule('candidate')}`;

export const confirmationDoctors = `(
  SELECT jsonb_agg(jsonb_build_object('slotId', option.id, 'displayName', option.display_name)
    ORDER BY option.reserved DESC, option.display_name, option.id)
  FROM (
    SELECT s.id, staff.display_name, true AS reserved
    FROM clinic_schema.clinic_staff staff
    WHERE staff.id = s.staff_id AND staff.clinic_location_id = s.clinic_location_id
      AND staff.role = 'VETERINARIAN' AND staff.active
    UNION ALL
    SELECT candidate.id, doctor.display_name, false AS reserved
    ${compatibleWindow}
  ) option
)`;

export async function reserveDoctorWindow(client: PoolClient, locationId: string, sourceId: string, targetId: string) {
  await lockLocationSchedule(client, locationId);
  const slots = await client.query<{id:string; staff_id:string|null; held_count:number}>(`
    SELECT id, staff_id, held_count FROM clinic_schema.appointment_slots
    WHERE id = ANY($1::uuid[]) AND clinic_location_id = $2
    ORDER BY id FOR UPDATE
  `, [[sourceId, targetId], locationId]);
  const target = slots.rows.find(row => row.id === targetId);
  const source = slots.rows.find(row => row.id === sourceId);
  if (!source?.held_count || !target?.staff_id) throw DomainErrors.slotUnavailable();
  await lockAssignedPhysician(client, target.staff_id);
  const available = await client.query(`
    SELECT 1 FROM clinic_schema.appointment_slots s WHERE s.id = $1 AND EXISTS (
      SELECT 1 ${compatibleWindow} AND candidate.id = $2
    )
  `, [sourceId, targetId]);
  if (!available.rowCount) throw DomainErrors.slotUnavailable();
  await client.query(`
    UPDATE clinic_schema.appointment_slots
    SET held_count = held_count + CASE WHEN id = $1 THEN -1 ELSE 1 END,
        version = version + 1, updated_at = clock_timestamp()
    WHERE id IN ($1, $2)
  `, [sourceId, targetId]);
}
