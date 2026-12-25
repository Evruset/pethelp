import { confirmationDoctors } from './confirmation-doctor';
import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { JwtPayload } from '../auth/auth.types';
import { DomainErrors } from '../common/domain-error';
import { DatabaseService } from '../database/database.service';
import { ClinicEmployeeAccessService } from './clinic-employee-access.service';

interface ManualConfirmationQueueRow {
  hold_id: string;
  hold_version: number;
  hold_expires_at: Date;
  manual_confirm_pending_at: Date;
  confirmation_sla_expires_at: Date;
  doctor_options: {slotId:string; displayName:string}[] | null;
  slot_id: string;
  slot_starts_at: Date;
  slot_ends_at: Date;
  pet_id:string|null;
  subject_kind?:'OWNER'|'GUEST';
  guest_contact_name?:string|null;guest_contact_phone?:string|null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  pet_name: string;
  pet_species: string;
  service_name: string | null;
  latest_audit_action: string | null;
  latest_audit_at: Date | null;
  latest_audit_actor_type: string | null;
}

interface HoldAuditTrailRow {
  id: string;
  event_ref: string;
  occurred_at: Date;
  actor_type: string;
  actor_id: string | null;
  action: string;
  correlation_id: string | null;
  causation_id: string | null;
  traceparent: string | null;
  retained_until: Date;
  payload_json: Record<string, unknown>;
}

export interface ManualConfirmationQueueItem {
  contact?: { displayName: string | null; phone: string | null; email: string | null };
  subjectKind?:'GUEST';
  guestContact?:{displayName:string|null;phone:string|null;phoneVerified:false};
  doctorOptions?: {slotId:string; displayName:string}[];
  holdId: string;
  version: number;
  holdExpiresAt: string;
  manualConfirmPendingAt: string;
  confirmationSlaExpiresAt: string;
  slot: { id: string; startsAt: string; endsAt: string };
  pet: { id: string|null; name: string; species: string };
  service: { displayName: string } | null;
  latestAudit: {
    action: string;
    occurredAt: string;
    actorType: string;
  } | null;
}

export interface ManualConfirmationQueueResult {
  clinicId: string;
  locationId: string;
  serverNow: string;
  items: ManualConfirmationQueueItem[];
}

export interface HoldAuditTrailItem {
  id: string;
  eventRef: string;
  occurredAt: string;
  actorType: string;
  actorId: string | null;
  action: string;
  correlationId: string | null;
  causationId: string | null;
  traceparent: string | null;
  retainedUntil: string;
  payload: Record<string, unknown>;
}

export interface HoldAuditTrailResult {
  holdId: string;
  clinicId: string;
  locationId: string;
  serverNow: string;
  items: HoldAuditTrailItem[];
}

@Injectable()
export class ClinicQueueService {
  constructor(
    private readonly database: DatabaseService,
    private readonly clinicAccess: ClinicEmployeeAccessService,
  ) {}

  async listManualConfirmationQueue(input: {
    clinicId: string;
    locationId: string;
    employee: JwtPayload;
    limit: number;
  }): Promise<ManualConfirmationQueueResult> {
    return this.database.withTransaction(async (client) => {
      await client.query("SET LOCAL statement_timeout = '250ms'");
      if (!input.employee.clinicIds?.includes(input.clinicId)) {
        throw DomainErrors.clinicScopeMismatch();
      }
      await this.clinicAccess.assertBookingQueueReadAccess(client, input.employee, input.clinicId, input.locationId);
      await this.clinicAccess.assertPatientRegistryReadAccess(client, input.employee, input.clinicId, input.locationId);
      await this.assertLocationBelongsToClinic(client, input.clinicId, input.locationId);

      const serverNow = await this.dbNow(client);
      const result = await client.query<ManualConfirmationQueueRow>(`
        WITH ranked AS (
        SELECT h.id AS hold_id, h.version AS hold_version,
               row_number() OVER (ORDER BY
                 (h.confirmation_sla_expires_at > $3::timestamptz
                  AND audit.action IS DISTINCT FROM 'booking.notes.requested') DESC,
                 h.state_changed_at, h.id) AS decision_rank,
               h.expires_at AS hold_expires_at,
               h.state_changed_at AS manual_confirm_pending_at,
               h.confirmation_sla_expires_at,
               ${confirmationDoctors} AS doctor_options,
               s.id AS slot_id, s.starts_at AS slot_starts_at, s.ends_at AS slot_ends_at,
               p.id AS pet_id,COALESCE(p.name,guest.pet_name,'Питомец гостя') AS pet_name,COALESCE(p.species,guest.pet_species,'UNKNOWN') AS pet_species,
               h.subject_kind,guest.contact_name AS guest_contact_name,guest.contact_phone AS guest_contact_phone,
               CASE WHEN h.subject_kind = 'GUEST' THEN guest.contact_name ELSE owner_identity.display_name END AS contact_name,
               CASE WHEN h.subject_kind = 'GUEST' THEN guest.contact_phone ELSE owner_identity.phone_e164 END AS contact_phone,
               owner_identity.email AS contact_email,
               cs.display_name AS service_name,
               audit.action AS latest_audit_action,
               audit.occurred_at AS latest_audit_at,
               audit.actor_type AS latest_audit_actor_type
        FROM booking_schema.booking_holds h
        JOIN clinic_schema.appointment_slots s ON s.id = h.slot_id
        LEFT JOIN pet_schema.pets p ON p.id=h.pet_id
        LEFT JOIN booking_schema.guest_booking_contexts guest ON guest.id=h.guest_context_id
        LEFT JOIN identity_schema.owner_identities owner_identity
          ON h.subject_kind <> 'GUEST' AND owner_identity.user_id = h.owner_id
        LEFT JOIN clinic_schema.clinic_services cs ON cs.id = s.service_id
        LEFT JOIN LATERAL (
          SELECT action, occurred_at, actor_type
          FROM audit_schema.audit_log
          WHERE aggregate_type = 'booking_hold'
            AND aggregate_id = h.id
          ORDER BY occurred_at DESC, id DESC
          LIMIT 1
        ) audit ON true
        WHERE s.clinic_location_id = $1::uuid
          AND h.state = 'MANUAL_CONFIRM_PENDING'
          AND h.confirmation_sla_expires_at IS NOT NULL
        ), visible AS (
          -- Keep the next decision reachable even when the page is full of clarifications.
          SELECT * FROM ranked ORDER BY (decision_rank=1) DESC, manual_confirm_pending_at, hold_id
          LIMIT $2
        )
        SELECT * FROM visible ORDER BY manual_confirm_pending_at, hold_id
      `, [input.locationId, input.limit, serverNow]);

      return {
        clinicId: input.clinicId,
        locationId: input.locationId,
        serverNow: serverNow.toISOString(),
        items: result.rows.map((row) => this.toItem(row)),
      };
    });
  }

  async auditTrail(input: {
    clinicId: string;
    locationId: string;
    holdId: string;
    employee: JwtPayload;
    limit: number;
  }): Promise<HoldAuditTrailResult> {
    return this.database.withTransaction(async (client) => {
      await client.query("SET LOCAL statement_timeout = '250ms'");
      if (!input.employee.clinicIds?.includes(input.clinicId)) {
        throw DomainErrors.clinicScopeMismatch();
      }
      await this.clinicAccess.assertBookingQueueReadAccess(client, input.employee, input.clinicId, input.locationId);
      await this.assertLocationBelongsToClinic(client, input.clinicId, input.locationId);
      await this.assertHoldBelongsToLocation(client, input.holdId, input.locationId);

      const serverNow = await this.dbNow(client);
      const result = await client.query<HoldAuditTrailRow>(`
        SELECT id, event_ref, occurred_at, actor_type, actor_id, action, correlation_id,
               causation_id, traceparent, retained_until, payload_json
        FROM audit_schema.audit_log
        WHERE aggregate_type = 'booking_hold'
          AND aggregate_id = $1::uuid
        ORDER BY occurred_at DESC, id DESC
        LIMIT $2
      `, [input.holdId, input.limit]);

      return {
        holdId: input.holdId,
        clinicId: input.clinicId,
        locationId: input.locationId,
        serverNow: serverNow.toISOString(),
        items: result.rows.map((row) => ({
          id: row.id,
          eventRef: row.event_ref,
          occurredAt: row.occurred_at.toISOString(),
          actorType: row.actor_type,
          actorId: row.actor_id,
          action: row.action,
          correlationId: row.correlation_id,
          causationId: row.causation_id,
          traceparent: row.traceparent,
          retainedUntil: row.retained_until.toISOString(),
          payload: row.payload_json,
        })),
      };
    });
  }

  private async assertLocationBelongsToClinic(client: PoolClient, clinicId: string, locationId: string): Promise<void> {
    const result = await client.query<{ id: string }>(`
      SELECT id FROM clinic_schema.clinic_locations
      WHERE id = $1::uuid AND clinic_id = $2::uuid AND status = 'ACTIVE'
      FOR SHARE
    `, [locationId, clinicId]);
    if (!result.rows[0]) throw DomainErrors.clinicScopeMismatch();
  }

  private async assertHoldBelongsToLocation(client: PoolClient, holdId: string, locationId: string): Promise<void> {
    const result = await client.query<{ id: string }>(`
      SELECT h.id
      FROM booking_schema.booking_holds h
      JOIN clinic_schema.appointment_slots s ON s.id = h.slot_id
      WHERE h.id = $1::uuid
        AND s.clinic_location_id = $2::uuid
      FOR SHARE OF h, s
    `, [holdId, locationId]);
    if (!result.rows[0]) throw DomainErrors.clinicScopeMismatch();
  }

  private toItem(row: ManualConfirmationQueueRow): ManualConfirmationQueueItem {
    return {
      ...(row.subject_kind==='GUEST'?{subjectKind:'GUEST' as const,guestContact:{displayName:row.guest_contact_name??null,phone:row.guest_contact_phone??null,phoneVerified:false as const}}:{}),
      contact: { displayName: row.contact_name ?? null, phone: row.contact_phone ?? null, email: row.contact_email ?? null },
      ...(row.doctor_options ? {doctorOptions: row.doctor_options} : {}),
      holdId: row.hold_id,
      version: row.hold_version,
      holdExpiresAt: row.hold_expires_at.toISOString(),
      manualConfirmPendingAt: row.manual_confirm_pending_at.toISOString(),
      confirmationSlaExpiresAt: row.confirmation_sla_expires_at.toISOString(),
      slot: { id: row.slot_id, startsAt: row.slot_starts_at.toISOString(), endsAt: row.slot_ends_at.toISOString() },
      pet: { id: row.pet_id, name: row.pet_name, species: row.pet_species },
      service: row.service_name ? { displayName: row.service_name } : null,
      latestAudit: row.latest_audit_action && row.latest_audit_at && row.latest_audit_actor_type ? {
        action: row.latest_audit_action,
        occurredAt: row.latest_audit_at.toISOString(),
        actorType: row.latest_audit_actor_type,
      } : null,
    };
  }

  private async dbNow(client: PoolClient): Promise<Date> {
    const result = await client.query<{ now: Date }>('SELECT clock_timestamp() AS now');
    return result.rows[0].now;
  }
}
