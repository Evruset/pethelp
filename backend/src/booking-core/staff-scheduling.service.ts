import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import { JwtPayload, Role } from '../auth/auth.types';
import { DomainErrors, DomainException } from '../common/domain-error';
import { DatabaseService } from '../database/database.service';
import { TraceContext } from '../observability/trace-context.context';
import { publicDoctorPolicyVersion } from '../public-catalog/doctor-publication-consent';
import {
  assertLinkedPhysicianHasNoOverlaps, assertHoursChangePreservesReservations, lockLocationSchedule,
  lockPhysicianSchedules, previewStaffSlots, StaffAdjustments, WorkingDay,
} from './schedule-policy';

export type SchedulePreview = {
  staffId: string; expectedVersion: number; date: string;
  draft?: { days?: WorkingDay[]; adjustments: StaffAdjustments };
};

export type StaffSchedulingCommand =
  | { action: 'LINK'; staffId: string; expectedVersion: number; employeeId: string }
  | { action: 'SET_HOURS'; staffId: string; expectedVersion: number; days?: WorkingDay[]; adjustments?: StaffAdjustments }
  | { action: 'REQUEST'; expectedVersion: number; kind: 'CONFIRM' | 'CHANGE'; days: WorkingDay[] | null }
  | { action: 'RESOLVE'; requestId: string; decision: 'APPROVE' | 'REJECT' };

type Staff = { staffId: string; employeeId: string | null; version: number };
type ScheduleRequest = {
  requestId: string; staffId: string; expectedVersion: number; days: WorkingDay[] | null;
  kind: 'CONFIRM' | 'CHANGE'; status: 'PENDING' | 'APPROVED' | 'REJECTED'; createdAt: Date;
};

@Injectable()
export class StaffSchedulingService {
  constructor(private readonly db: DatabaseService, private readonly traceContext: TraceContext) {}

  async read(employee: JwtPayload, clinicId: string, locationId: string) {
    return this.db.withTransaction(async (client) => {
      const { role, ...clinic } = await this.authorize(client, employee, clinicId, locationId, false);
      const viewer = role === Role.CLINIC_ADMIN ? null : employee.sub;
      const staff = await client.query<Staff & { displayName: string; specialty: string | null; days: WorkingDay[]; adjustments: StaffAdjustments }>(`
        SELECT s.id AS "staffId", s.display_name AS "displayName", s.employee_id AS "employeeId", s.version,
               (SELECT sp.name FROM clinical_schema.doctor_identity_links link
                JOIN catalog_schema.doctors doctor ON doctor.id = link.doctor_id AND doctor.clinic_location_id = link.location_id
                JOIN catalog_schema.specialties sp ON sp.id = doctor.specialty_id
                WHERE link.staff_id = s.id AND link.location_id = s.clinic_location_id
                  AND link.user_id = s.employee_id AND link.active) AS specialty,
               jsonb_build_object(
                 'breakTime', CASE WHEN s.break_start IS NOT NULL THEN
                   jsonb_build_object('start', to_char(s.break_start, 'HH24:MI'), 'end', to_char(s.break_end, 'HH24:MI')) END,
                 'exceptions', COALESCE((
                   SELECT jsonb_agg(jsonb_build_object(
                     'date', e.local_date, 'opensAt', to_char(e.opens_at, 'HH24:MI'),
                     'closesAt', to_char(e.closes_at, 'HH24:MI'), 'reason', e.reason
                   ) ORDER BY e.local_date)
                   FROM clinic_schema.staff_schedule_exceptions e WHERE e.staff_id = s.id AND e.local_date >= $3::date
                 ), '[]'::jsonb)
               ) AS adjustments,
               COALESCE((
                 SELECT jsonb_agg(jsonb_build_object(
                   'weekday', h.weekday, 'opensAt', to_char(h.opens_at, 'HH24:MI'),
                   'closesAt', to_char(h.closes_at, 'HH24:MI'), 'active', h.active
                 ) ORDER BY h.weekday)
                 FROM clinic_schema.staff_working_hours h WHERE h.staff_id = s.id
               ), '[]'::jsonb) AS days
        FROM clinic_schema.clinic_staff s
        WHERE s.clinic_location_id = $1 AND s.active AND s.role = 'VETERINARIAN'
          AND ($2::uuid IS NULL OR s.employee_id = $2)
        ORDER BY s.display_name, s.id
      `, [locationId, viewer, clinic.today]);
      const candidates = viewer ? [] : (await client.query<{ employeeId: string }>(`
        SELECT employee_id AS "employeeId" FROM clinic_schema.employee_location_memberships
        WHERE clinic_location_id = $1 AND role = 'CLINIC_VETERINARIAN' AND active AND revoked_at IS NULL
        ORDER BY employee_id
      `, [locationId])).rows;
      const requests = await client.query<ScheduleRequest>(`
        SELECT id AS "requestId", staff_id AS "staffId", kind, status, expected_version AS "expectedVersion",
               days, created_at AS "createdAt"
        FROM clinic_schema.staff_schedule_requests
        WHERE staff_id = ANY($1::uuid[]) AND ($2::uuid IS NULL OR requested_by = $2)
        ORDER BY created_at DESC, id
      `, [staff.rows.map((s) => s.staffId), viewer]);
      return { clinic, role, staff: staff.rows, candidates, requests: requests.rows };
    }, { isolationLevel: 'REPEATABLE READ', readOnly: true });
  }

  async preview(employee: JwtPayload, clinicId: string, locationId: string, input: SchedulePreview) {
    return this.db.withTransaction(async (client) => {
      const { role, today } = await this.authorize(client, employee, clinicId, locationId, false);
      if (role !== Role.CLINIC_ADMIN) throw DomainErrors.clinicScopeMismatch();
      if (input.date < today) throw DomainErrors.slotUnavailable();
      const staff = await client.query<{ version: number; publicProfile: boolean }>(`
        SELECT s.version, EXISTS (
          SELECT 1 FROM clinic_schema.active_doctor_publication_consents consent
          WHERE consent.staff_id = s.id AND consent.location_id = s.clinic_location_id AND consent.policy_version = $3
        ) AS "publicProfile"
        FROM clinic_schema.clinic_staff s
        WHERE s.id = $1 AND s.clinic_location_id = $2 AND s.active AND s.role = 'VETERINARIAN'
      `, [input.staffId, locationId, publicDoctorPolicyVersion() ?? null]);
      if (!staff.rows[0]) throw DomainErrors.staffNotFound();
      if (staff.rows[0].version !== input.expectedVersion) throw DomainErrors.staffVersionStale();
      const services = await client.query<{
        id: string; displayName: string; durationMinutes: number; priceAmount: string; currency: string;
      }>(`
        SELECT id, display_name AS "displayName", duration_minutes AS "durationMinutes",
               price_amount::text AS "priceAmount", currency
        FROM clinic_schema.clinic_services
        WHERE clinic_location_id = $1 AND active ORDER BY display_name, id
      `, [locationId]);
      const slots = await previewStaffSlots(client, locationId, input.staffId, input.date, input.draft);
      return { services: services.rows, slots, publicProfile: staff.rows[0].publicProfile };
    }, { isolationLevel: 'REPEATABLE READ', readOnly: true });
  }

  async execute(employee: JwtPayload, clinicId: string, locationId: string, key: string, command: StaffSchedulingCommand) {
    return this.db.withTransaction(async (client) => {
      await client.query("SET LOCAL lock_timeout = '50ms'");
      const { role, today } = await this.authorize(client, employee, clinicId, locationId, true);
      const requiredRole = command.action === 'REQUEST' ? Role.CLINIC_VETERINARIAN : Role.CLINIC_ADMIN;
      if (role !== requiredRole) throw DomainErrors.clinicScopeMismatch();

      await lockLocationSchedule(client, locationId);
      const ownStaff = command.action === 'REQUEST' ? await this.staff(client, locationId, null, employee.sub) : null;
      const scope = `staff-scheduling:${clinicId}:${locationId}:${employee.sub}`;
      if (await this.replay(client, scope, key, command, ownStaff?.staffId)) return;

      let staffId: string;
      let requestId: string | undefined;
      if (command.action === 'RESOLVE') {
        requestId = command.requestId;
        staffId = await this.resolve(client, locationId, employee.sub, command);
      } else {
        const staff = command.action === 'REQUEST' ? ownStaff! : await this.staff(client, locationId, command.staffId, null);
        staffId = staff.staffId;
        if (staff.version !== command.expectedVersion) throw DomainErrors.staffVersionStale();
        switch (command.action) {
          case 'LINK':
            await this.assertVeterinarian(client, locationId, command.employeeId);
            await lockPhysicianSchedules(client, [staff.employeeId, command.employeeId]);
            await client.query(`
              UPDATE clinic_schema.clinic_staff SET employee_id = $2, version = version + 1, updated_at = clock_timestamp()
              WHERE id = $1
            `, [staffId, command.employeeId]);
            await assertLinkedPhysicianHasNoOverlaps(client, staffId);
            break;
          case 'SET_HOURS':
            if (staff.employeeId) await this.assertVeterinarian(client, locationId, staff.employeeId);
            if (command.adjustments?.exceptions.some((entry) => entry.date < today)) {
              throw new DomainException(400, 'INVALID_REQUEST', 'Exception date is in the past.');
            }
            await this.setHours(client, locationId, staffId, command.days, command.adjustments, today);
            break;
          case 'REQUEST':
            requestId = (await client.query<{ id: string }>(`
              INSERT INTO clinic_schema.staff_schedule_requests (staff_id, requested_by, expected_version, kind, days)
              VALUES ($1, $2, $3, $4, $5::jsonb) RETURNING id
            `, [staffId, employee.sub, staff.version, command.kind, command.days && JSON.stringify(command.days)])).rows[0].id;
            break;
        }
      }
      await client.query(`
        INSERT INTO audit_schema.audit_log (actor_type, actor_id, action, aggregate_type, aggregate_id, correlation_id, payload_json)
        VALUES ('CLINIC_EMPLOYEE', $1, $2, 'clinic_staff', $3, $4, $5::jsonb)
      `, [employee.sub, `clinic.schedule.staff.${command.action.toLowerCase()}`, staffId, this.traceContext.getCorrelationId() ?? key,
        JSON.stringify({ clinicId, locationId, requestId, ...command })]);
    }, { isolationLevel: 'READ COMMITTED' }).catch((error: { code?: string; constraint?: string }) => {
      if (error.code === '55P03' || error.code === '57014') throw DomainErrors.slotLockedRetry();
      if (error.code === '23505' && error.constraint === 'clinic_staff_location_employee_idx') {
        throw new DomainException(409, 'STAFF_EMPLOYEE_ALREADY_LINKED', 'Employee is already linked to a staff profile.');
      }
      throw error;
    });
  }

  // The general schedule capability includes receptionists and excludes veterinarians.
  // This endpoint requires both a matching token role and the exact branch's current role.
  private async authorize(client: PoolClient, employee: JwtPayload, clinicId: string, locationId: string, lock: boolean) {
    if (!employee.clinicIds?.includes(clinicId) || !employee.locationIds?.includes(locationId)) throw DomainErrors.clinicScopeMismatch();
    const membership = await client.query<{ role: Role; name: string; address: string; timezone: string; today: string }>(`
      SELECT m.role, c.public_name AS name, l.address, c.timezone,
             to_char(transaction_timestamp() AT TIME ZONE c.timezone, 'YYYY-MM-DD') AS today
      FROM clinic_schema.employee_location_memberships m
      JOIN clinic_schema.clinic_locations l ON l.id = m.clinic_location_id AND l.status = 'ACTIVE'
      JOIN clinic_schema.clinics c ON c.id = l.clinic_id AND c.status = 'ACTIVE'
      WHERE m.employee_id = $1 AND c.id = $2 AND l.id = $3 AND m.active AND m.revoked_at IS NULL
        AND m.role IN ('CLINIC_ADMIN', 'CLINIC_VETERINARIAN')
      ${lock ? 'FOR SHARE OF m, l, c' : ''}
    `, [employee.sub, clinicId, locationId]);
    const role = membership.rows[0]?.role;
    if (!role || !employee.roles.includes(role)) throw DomainErrors.clinicScopeMismatch();
    return membership.rows[0];
  }

  private async assertVeterinarian(client: PoolClient, locationId: string, employeeId: string) {
    const member = await client.query(`
      SELECT 1 FROM clinic_schema.employee_location_memberships
      WHERE clinic_location_id = $1 AND employee_id = $2 AND role = 'CLINIC_VETERINARIAN'
        AND active AND revoked_at IS NULL FOR SHARE
    `, [locationId, employeeId]);
    if (!member.rowCount) throw DomainErrors.clinicScopeMismatch();
  }

  private async staff(client: PoolClient, locationId: string, staffId: string | null, employeeId: string | null) {
    const result = await client.query<Staff>(`
      SELECT id AS "staffId", employee_id AS "employeeId", version FROM clinic_schema.clinic_staff
      WHERE clinic_location_id = $1 AND active AND role = 'VETERINARIAN'
        AND (id = $2 OR employee_id = $3) FOR UPDATE
    `, [locationId, staffId, employeeId]);
    if (!result.rows[0]) throw employeeId ? DomainErrors.clinicScopeMismatch() : DomainErrors.staffNotFound();
    return result.rows[0];
  }

  private async resolve(client: PoolClient, locationId: string, actor: string, command: Extract<StaffSchedulingCommand, { action: 'RESOLVE' }>) {
    const result = await client.query<Pick<ScheduleRequest, 'staffId' | 'status' | 'days' | 'expectedVersion'> & { requestedBy: string }>(`
      SELECT r.staff_id AS "staffId", r.requested_by AS "requestedBy", r.status, r.days, r.expected_version AS "expectedVersion"
      FROM clinic_schema.staff_schedule_requests r JOIN clinic_schema.clinic_staff s ON s.id = r.staff_id
      WHERE r.id = $1 AND s.clinic_location_id = $2 FOR UPDATE OF r
    `, [command.requestId, locationId]);
    const row = result.rows[0];
    if (!row) throw DomainErrors.staffNotFound();
    if (row.status !== 'PENDING') throw DomainErrors.invalidTransition();
    const staff = await this.staff(client, locationId, row.staffId, null);
    if (command.decision === 'APPROVE') {
      if (staff.version !== row.expectedVersion || staff.employeeId !== row.requestedBy) throw DomainErrors.staffVersionStale();
      await this.assertVeterinarian(client, locationId, row.requestedBy);
      if (row.days) await this.setHours(client, locationId, staff.staffId, row.days);
    }
    await client.query(`
      UPDATE clinic_schema.staff_schedule_requests SET status = $2, resolved_by = $3, resolved_at = clock_timestamp()
      WHERE id = $1 AND status = 'PENDING'
    `, [command.requestId, command.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED', actor]);
    return staff.staffId;
  }

  private async setHours(
    client: PoolClient, locationId: string, staffId: string, days: WorkingDay[] | undefined,
    adjustments?: StaffAdjustments, today?: string,
  ) {
    await assertHoursChangePreservesReservations(client, locationId, staffId, days, adjustments);
    // Older clients and approved weekly requests must leave both adjustments intact.
    if (adjustments) {
      await client.query(`
        UPDATE clinic_schema.clinic_staff SET break_start = $2, break_end = $3 WHERE id = $1
      `, [staffId, adjustments.breakTime?.start ?? null, adjustments.breakTime?.end ?? null]);
      await client.query(`
        DELETE FROM clinic_schema.staff_schedule_exceptions WHERE staff_id = $1 AND local_date >= $2::date
      `, [staffId, today]);
      await client.query(`
        INSERT INTO clinic_schema.staff_schedule_exceptions (staff_id, local_date, opens_at, closes_at, reason)
        SELECT $1, date, "opensAt", "closesAt", reason FROM jsonb_to_recordset($2::jsonb)
          AS entry(date date, "opensAt" time, "closesAt" time, reason text)
      `, [staffId, JSON.stringify(adjustments.exceptions)]);
    }
    if (days) await client.query(`
      INSERT INTO clinic_schema.staff_working_hours (staff_id, weekday, opens_at, closes_at, active)
      SELECT $1, weekday, "opensAt", "closesAt", active FROM jsonb_to_recordset($2::jsonb)
        AS hours(weekday integer, "opensAt" time, "closesAt" time, active boolean)
      ON CONFLICT (staff_id, weekday) DO UPDATE
        SET opens_at = excluded.opens_at, closes_at = excluded.closes_at, active = excluded.active
    `, [staffId, JSON.stringify(days)]);
    await client.query(`
      UPDATE clinic_schema.clinic_staff SET version = version + 1, updated_at = clock_timestamp() WHERE id = $1
    `, [staffId]);
  }

  private async replay(client: PoolClient, scope: string, key: string, command: StaffSchedulingCommand, staffId?: string) {
    const fingerprint = createHash('sha256').update(JSON.stringify({ command, staffId })).digest('hex');
    // The 204 receipt is visible only if the same transaction also commits the command and audit.
    const receipt = await client.query(`
      INSERT INTO booking_schema.idempotency_records (scope, idempotency_key, status, response_status, response_body)
      VALUES ($1, $2, 'COMPLETED', 204, jsonb_build_object('fingerprint', $3::text))
      ON CONFLICT (scope, idempotency_key) DO NOTHING
    `, [scope, key, fingerprint]);
    if (receipt.rowCount) return false;
    const existing = await client.query<{ fingerprint: string }>(`
      SELECT response_body->>'fingerprint' AS fingerprint FROM booking_schema.idempotency_records
      WHERE scope = $1 AND idempotency_key = $2 AND status = 'COMPLETED'
    `, [scope, key]);
    if (!existing.rows[0]) throw DomainErrors.idempotencyInProgress();
    if (existing.rows[0].fingerprint !== fingerprint) throw DomainErrors.idempotencyPayloadConflict();
    return true;
  }
}
