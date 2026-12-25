import { reserveDoctorWindow } from './confirmation-doctor';
import { HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { createHash } from 'crypto';
import type { PoolClient } from 'pg';
import { JwtPayload, Role } from '../auth/auth.types';
import { DomainErrors, DomainException } from '../common/domain-error';
import { DatabaseService } from '../database/database.service';
import { TraceContext } from '../observability/trace-context.context';
import { mvpScope } from '../config/mvp-scope.config';
import { canTransition } from './booking-state-machine';
import { ClinicEmployeeAccessService } from './clinic-employee-access.service';
import { ClinicPatientAssociationLifecycleService } from './clinic-patient-association-lifecycle.service';
import { ConfirmHoldResult, HoldRow, ReleaseHoldResult, RequestCancellationResult, RequestNotesResult, SlotRow } from './booking.types';

interface LockedHoldAndSlot {
  hold_id: string;
  hold_owner_id:string|null;
  hold_pet_id:string|null;
  hold_subject_kind?:'OWNER'|'GUEST';
  hold_guest_context_id?:string|null;
  hold_state: HoldRow['state'];
  hold_expires_at: Date;
  hold_confirmation_sla_expires_at: Date | null;
  hold_state_changed_at: Date;
  hold_version: number;
  hold_created_at: Date;
  slot_id: string;
  clinic_location_id: string;
  slot_starts_at: Date;
  slot_ends_at: Date;
  slot_capacity: number;
  slot_booked_count: number;
  slot_held_count: number;
  slot_state: SlotRow['state'];
  slot_version: number;
}

interface ReleaseHoldRow {
  id: string;
  slot_id: string;
  owner_id: string|null;
  state: HoldRow['state'];
  expires_at: Date;
  alternative_slot_id: string | null;
  alternative_expires_at: Date | null;
  version: number;
  slot_starts_at?: Date;
}

interface ClinicReceiptEvidence {
  doctorSlotId?: string;
  previousConfirmFingerprint?: string;
  holdId: string;
  expectedVersion: number;
  eventType: 'booking.confirmed.v1' | 'booking.hold.released.v1' | 'booking.notes.requested.v1';
  payload: { employeeId: string; declineReason?: string; requestedNote?: string };
}

interface IdempotencyRow {
  status: 'PROCESSING' | 'COMPLETED';
  response_status: number | null;
  response_body: Record<string, unknown> | null;
  request_fingerprint?: string | null;
}

@Injectable()
export class BookingSecurityService {
  private readonly logger = new Logger(BookingSecurityService.name);
  private readonly traceContext = new TraceContext();

  constructor(
    private readonly database: DatabaseService,
    private readonly clinicAccess: ClinicEmployeeAccessService,
    @Optional() private readonly patientAssociation?: ClinicPatientAssociationLifecycleService,
  ) {}

  async confirmManualHold(input: { doctorSlotId?: string; holdId: string; employee: JwtPayload; idempotencyKey: string; correlationId: string; expectedVersion: number }): Promise<ConfirmHoldResult> {
    try {
      const outcome = await this.database.withTransaction(async (client) => {
        await this.setInteractiveTransactionLimits(client);
        const locked = await this.lockHoldAndSlot(client, input.holdId);
        if (!locked) throw DomainErrors.holdNotFound();

        await this.clinicAccess.assertLocationAccess(client, input.employee, locked.clinic_location_id);
        const scope = `booking.confirm-manual-hold:${input.employee.sub}`;
        const replay = await this.acquireClinicCommand(client, scope, input.idempotencyKey, {
          holdId: locked.hold_id, expectedVersion: input.expectedVersion, eventType: 'booking.confirmed.v1',
          payload: { employeeId: input.employee.sub },
          // G-09 hashed the UUID spelling supplied by the caller before PostgreSQL normalized it.
          doctorSlotId: input.doctorSlotId,
          previousConfirmFingerprint: !input.doctorSlotId && mvpScope.pilot && input.holdId !== locked.hold_id
            ? createHash('sha256').update(JSON.stringify({ holdId: input.holdId, expectedVersion: input.expectedVersion })).digest('hex')
            : undefined,
        });
        if (replay) return replay as unknown as ConfirmHoldResult;

        const hold = this.toHold(locked);
        const slot = this.toSlot(locked);
        if (hold.version !== input.expectedVersion) throw DomainErrors.slotVersionStale();
        const { now, expired } = await this.manualDeadline(client, hold.id);
        if (mvpScope.pilot && hold.state === 'MANUAL_CONFIRM_PENDING') {
          if (expired) return this.recordExpiryFailure(client, scope, input.idempotencyKey);
        } else if ((hold.confirmation_sla_expires_at && hold.confirmation_sla_expires_at <= now) ||
            (hold.state === 'MANUAL_CONFIRM_PENDING' && hold.expires_at <= now)) {
          throw DomainErrors.holdExpired();
        }
        if (hold.state === 'MANUAL_CONFIRM_PENDING') {
          const earlierHoldId = await this.findEarlierActionableQueueHold(client, hold, slot.clinic_location_id, now);
          if (earlierHoldId) {
            const error = DomainErrors.queueFifoViolation();
            await this.completeIdempotency(client, scope, input.idempotencyKey, error.getResponse(), error.getStatus());
            throw error;
          }
        }
        if (!canTransition(hold.state, 'CONFIRMED')) throw DomainErrors.invalidTransition();

        if (input.doctorSlotId && input.doctorSlotId !== slot.id) {
          if (hold.state !== 'MANUAL_CONFIRM_PENDING') throw DomainErrors.invalidTransition();
          await reserveDoctorWindow(client, slot.clinic_location_id, slot.id, input.doctorSlotId);
          slot.id = input.doctorSlotId;
        }
        const updatedHold = await client.query<HoldRow>(`
          UPDATE booking_schema.booking_holds
          SET state = 'CONFIRMED', slot_id = $2::uuid,
              confirmation_sla_expires_at = NULL,
              state_changed_at = clock_timestamp(),
              version = version + 1,
              updated_at = clock_timestamp()
          WHERE id = $1::uuid
          RETURNING id, slot_id, owner_id, pet_id, state, expires_at, state_changed_at, version, created_at
        `, [hold.id, slot.id]);
        const booked = await client.query(`
          UPDATE clinic_schema.appointment_slots
          SET held_count = held_count - 1,
              booked_count = booked_count + 1,
              status = CASE
                WHEN booked_count + 1 >= capacity THEN 'BOOKED'
                WHEN held_count - 1 > 0 THEN 'LOCKED_BY_HOLD'
                ELSE 'AVAILABLE'
              END,
              version = version + 1,
              updated_at = clock_timestamp()
          WHERE id = $1::uuid
            AND held_count > 0
            AND booked_count < capacity
        `, [slot.id]);
        if (!booked.rowCount) throw DomainErrors.slotUnavailable();
        const appointment = await client.query<{ id: string; version: number }>(`
          INSERT INTO booking_schema.appointments (hold_id,owner_id,pet_id,clinic_location_id,slot_id,subject_kind,guest_context_id)
          VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6,$7::uuid)
          RETURNING id, version
        `, [hold.id,hold.owner_id,hold.pet_id,slot.clinic_location_id,slot.id,hold.subject_kind??'OWNER',hold.guest_context_id??null]);
        const result: ConfirmHoldResult = { holdId: hold.id, appointmentId: appointment.rows[0].id, state: 'CONFIRMED', slotId: slot.id, correlationId: input.correlationId };

        const appointmentEvent = await client.query<{ id: string }>(`
          INSERT INTO booking_schema.appointment_events (appointment_id, hold_id, event_type, actor_type, actor_id, correlation_id, payload_json)
          VALUES ($1::uuid, $2::uuid, 'CONFIRMED', 'CLINIC_EMPLOYEE', $3::uuid, $4::uuid, $5::jsonb)
          RETURNING id
        `, [result.appointmentId, hold.id, input.employee.sub, input.correlationId, JSON.stringify({ slotId: slot.id, clinicLocationId: slot.clinic_location_id })]);
        await this.writeOutbox(client, 'booking.confirmed.v1', input.correlationId, hold.id, updatedHold.rows[0].version, {...result,employeeId:input.employee.sub,clinicLocationId:slot.clinic_location_id,...(hold.subject_kind==='GUEST'?{subjectKind:'GUEST',guestContextId:hold.guest_context_id}:{})});
        if(this.patientAssociation&&hold.subject_kind!=='GUEST'&&hold.pet_id){
          const scope = await client.query<{ clinic_id: string; consent_id: string | null }>(`
            SELECT location.clinic_id::text,
                   consent.id::text AS consent_id
            FROM clinic_schema.clinic_locations location
            LEFT JOIN LATERAL (
              SELECT candidate.id
              FROM clinic_schema.clinic_patient_consents candidate
              WHERE candidate.clinic_id = location.clinic_id
                AND candidate.clinic_location_id = location.id
                AND candidate.pet_id = $2::uuid
                AND candidate.purpose = 'PATIENT_ADMIN_REGISTRY'
                AND candidate.granted_at <= clock_timestamp()
                AND (candidate.expires_at IS NULL OR candidate.expires_at > clock_timestamp())
                AND candidate.revoked_at IS NULL
              ORDER BY candidate.granted_at DESC, candidate.id DESC
              LIMIT 1
            ) consent ON true
            WHERE location.id = $1::uuid
          `, [slot.clinic_location_id, hold.pet_id]);
          const producerScope = scope.rows[0];
          if (producerScope?.consent_id) {
            const projection = await this.patientAssociation.applyManualConfirmationInTransaction(client, {
              sourceEventId: appointmentEvent.rows[0].id,
              sourceAppointmentId: appointment.rows[0].id,
              sourceAggregateVersion: appointment.rows[0].version,
              tenantId: producerScope.clinic_id,
              clinicId: producerScope.clinic_id,
              locationId: slot.clinic_location_id,
              petId: hold.pet_id,
              consentId: producerScope.consent_id,
              correlationId: input.correlationId,
            });
            if (projection.kind === 'REJECTED' && projection.code === 'VERSION_CONFLICT') {
              throw DomainErrors.bookingUnavailable();
            }
          }
        }
        await this.writeAudit(client, 'CLINIC_EMPLOYEE', input.employee.sub, 'booking.confirmed', hold.id, input.correlationId, { appointmentId: result.appointmentId, clinicLocationId: slot.clinic_location_id });
        await this.completeIdempotency(client, scope, input.idempotencyKey, result, HttpStatus.OK);
        return result;
      });
      if (outcome instanceof DomainException) throw outcome;
      return outcome;
    } catch (error) {
      throw this.mapPgError(error);
    }
  }

  async declineManualHold(input: { holdId: string; employee: JwtPayload; idempotencyKey: string; correlationId: string; expectedVersion: number; declineReason?: string }): Promise<ReleaseHoldResult> {
    try {
      return await this.database.withTransaction(async (client) => {
        await this.setInteractiveTransactionLimits(client);
        const locked = await this.lockHoldAndSlot(client, input.holdId);
        if (!locked) throw DomainErrors.holdNotFound();

        await this.clinicAccess.assertLocationAccess(client, input.employee, locked.clinic_location_id);
        const scope = `booking.decline-manual-hold:${input.employee.sub}`;
        const reason = input.declineReason?.trim() || 'CLINIC_DECLINED';
        const replay = await this.acquireClinicCommand(client, scope, input.idempotencyKey, {
          holdId: locked.hold_id, expectedVersion: input.expectedVersion, eventType: 'booking.hold.released.v1',
          payload: { employeeId: input.employee.sub, declineReason: reason },
        });
        if (replay) return replay as unknown as ReleaseHoldResult;

        const hold = this.toHold(locked);
        const slot = this.toSlot(locked);
        if (hold.version !== input.expectedVersion) throw DomainErrors.slotVersionStale();
        const now = await this.dbNow(client);
        if (hold.confirmation_sla_expires_at && hold.confirmation_sla_expires_at <= now) {
          await this.completeIdempotency(client, scope, input.idempotencyKey, DomainErrors.holdExpired().getResponse(), DomainErrors.holdExpired().getStatus());
          throw DomainErrors.holdExpired();
        }
        if (hold.state === 'MANUAL_CONFIRM_PENDING' && hold.expires_at <= now) {
          await this.expireLockedHold(client, hold, slot, input.correlationId, 'manual-decline-detected-expiry');
          await this.completeIdempotency(client, scope, input.idempotencyKey, DomainErrors.holdExpired().getResponse(), DomainErrors.holdExpired().getStatus());
          throw DomainErrors.holdExpired();
        }
        if (hold.state === 'MANUAL_CONFIRM_PENDING') {
          const earlierHoldId = await this.findEarlierActionableQueueHold(client, hold, slot.clinic_location_id, now);
          if (earlierHoldId) {
            const error = DomainErrors.queueFifoViolation();
            await this.completeIdempotency(client, scope, input.idempotencyKey, error.getResponse(), error.getStatus());
            throw error;
          }
        }
        if (!canTransition(hold.state, 'RELEASED')) throw DomainErrors.invalidTransition();

        await this.releaseSlotCounter(client, slot.id);
        const updated = await client.query<HoldRow>(`
          UPDATE booking_schema.booking_holds
          SET state = 'RELEASED',
              confirmation_sla_expires_at = NULL,
              state_changed_at = clock_timestamp(),
              version = version + 1,
              updated_at = clock_timestamp()
          WHERE id = $1::uuid
          RETURNING id, slot_id, owner_id, pet_id, state, expires_at, state_changed_at, version, created_at
        `, [hold.id]);
        const result: ReleaseHoldResult = { holdId: hold.id, state: 'RELEASED', slotId: slot.id, correlationId: input.correlationId };

        await this.writeOutbox(client, 'booking.hold.released.v1', input.correlationId, hold.id, updated.rows[0].version, {
          ...result,
          reason: 'CLINIC_DECLINED',
          declineReason: reason,
          employeeId: input.employee.sub,
          clinicLocationId: slot.clinic_location_id,
        });
        await this.writeAudit(client, 'CLINIC_EMPLOYEE', input.employee.sub, 'booking.declined', hold.id, input.correlationId, {
          slotId: slot.id,
          clinicLocationId: slot.clinic_location_id,
          reason,
        });
        await this.completeIdempotency(client, scope, input.idempotencyKey, result, HttpStatus.OK);
        return result;
      });
    } catch (error) {
      throw this.mapPgError(error);
    }
  }

  async requestOwnerNotes(input: { holdId: string; employee: JwtPayload; idempotencyKey: string; correlationId: string; expectedVersion: number; noteRequest: string }): Promise<RequestNotesResult> {
    try {
      return await this.database.withTransaction(async (client) => {
        await this.setInteractiveTransactionLimits(client);
        const locked = await this.lockHoldAndSlot(client, input.holdId);
        if (!locked) throw DomainErrors.holdNotFound();

        await this.clinicAccess.assertLocationAccess(client, input.employee, locked.clinic_location_id);
        const scope = `booking.request-owner-notes:${input.employee.sub}`;
        const noteRequest = input.noteRequest.trim();
        const replay = await this.acquireClinicCommand(client, scope, input.idempotencyKey, {
          holdId: locked.hold_id, expectedVersion: input.expectedVersion, eventType: 'booking.notes.requested.v1',
          payload: { employeeId: input.employee.sub, requestedNote: noteRequest },
        });
        if (replay) return replay as unknown as RequestNotesResult;

        const hold = this.toHold(locked);
        const slot = this.toSlot(locked);
        if (hold.version !== input.expectedVersion) throw DomainErrors.slotVersionStale();
        const now = await this.dbNow(client);
        if (hold.confirmation_sla_expires_at && hold.confirmation_sla_expires_at <= now) {
          await this.completeIdempotency(client, scope, input.idempotencyKey, DomainErrors.holdExpired().getResponse(), DomainErrors.holdExpired().getStatus());
          throw DomainErrors.holdExpired();
        }
        if (hold.state === 'MANUAL_CONFIRM_PENDING' && hold.expires_at <= now) {
          await this.expireLockedHold(client, hold, slot, input.correlationId, 'request-notes-detected-expiry');
          await this.completeIdempotency(client, scope, input.idempotencyKey, DomainErrors.holdExpired().getResponse(), DomainErrors.holdExpired().getStatus());
          throw DomainErrors.holdExpired();
        }
        if (hold.state === 'MANUAL_CONFIRM_PENDING') {
          const earlierHoldId = await this.findEarlierActionableQueueHold(client, hold, slot.clinic_location_id, now);
          if (earlierHoldId) {
            const error = DomainErrors.queueFifoViolation();
            await this.completeIdempotency(client, scope, input.idempotencyKey, error.getResponse(), error.getStatus());
            throw error;
          }
        }
        if (hold.state !== 'MANUAL_CONFIRM_PENDING') throw DomainErrors.invalidTransition();

        const updated = await client.query<{ version: number }>(`
          UPDATE booking_schema.booking_holds
          SET version = version + 1,
              updated_at = clock_timestamp()
          WHERE id = $1::uuid
          RETURNING version
        `, [hold.id]);
        const result: RequestNotesResult = {
          holdId: hold.id,
          state: 'MANUAL_CONFIRM_PENDING',
          slotId: slot.id,
          version: updated.rows[0].version,
          requestedNote: noteRequest,
          correlationId: input.correlationId,
        };

        await this.writeOutbox(client, 'booking.notes.requested.v1', input.correlationId, hold.id, updated.rows[0].version, {
          ...result,
          employeeId: input.employee.sub,
          ownerId: hold.owner_id,
          petId: hold.pet_id,
          clinicLocationId: slot.clinic_location_id,
        });
        await this.writeAudit(client, 'CLINIC_EMPLOYEE', input.employee.sub, 'booking.notes.requested', hold.id, input.correlationId, {
          slotId: slot.id,
          clinicLocationId: slot.clinic_location_id,
          noteRequest,
        });
        await this.completeIdempotency(client, scope, input.idempotencyKey, result, HttpStatus.OK);
        return result;
      });
    } catch (error) {
      throw this.mapPgError(error);
    }
  }

  async releaseHold(input: { holdId: string; actor: JwtPayload; idempotencyKey: string; correlationId: string; expectedVersion?: number; reasonCode?: string; normalizeOwnerNotFound?: boolean }): Promise<ReleaseHoldResult | RequestCancellationResult> {
    try {
      const outcome = await this.database.withTransaction(async (client) => {
        await this.setInteractiveTransactionLimits(client);
        const hold = await this.lockReleaseHold(client, input.holdId);
        if (!hold) throw DomainErrors.holdNotFound();

        const systemWorker = input.actor.roles.includes(Role.SYSTEM_WORKER);
        if (!systemWorker && hold.owner_id !== input.actor.sub) {
          if (input.normalizeOwnerNotFound) throw DomainErrors.holdNotFound();
          throw DomainErrors.holdOwnerMismatch();
        }
        const scope = `booking.owner-cancel:${input.actor.sub}:${hold.id}`;
        const fingerprint = createHash('sha256').update(JSON.stringify({ expectedVersion: input.expectedVersion ?? null, holdId: hold.id, reasonCode: input.reasonCode ?? null })).digest('hex');
        const replay = await this.acquireIdempotency(client, scope, input.idempotencyKey, fingerprint);
        if (replay) return replay as unknown as ReleaseHoldResult;

        if (input.expectedVersion !== undefined && hold.version !== input.expectedVersion) {
          throw DomainErrors.bookingVersionStale();
        }

        if((await client.query('SELECT id FROM clinical_schema.visits WHERE booking_hold_id=$1',[hold.id])).rows[0])throw DomainErrors.invalidTransition();

        const pilotConfirmedCancellation = mvpScope.pilot && hold.state === 'CONFIRMED';
        const externallyCancelled = ['CONFIRMED', 'MIS_HELD', 'MIS_RESERVATION_PENDING', 'MIS_RECONCILIATION_PENDING'].includes(hold.state);
        const locallyReleasable = ['MANUAL_CONFIRM_PENDING', 'ALTERNATIVE_PENDING'].includes(hold.state);
        if (!externallyCancelled && !locallyReleasable) {
          throw DomainErrors.invalidTransition();
        }

        // Legacy confirmed or externally-held bookings remain capacity-accounted
        // until the clinic/external workflow confirms cancellation.
        if (externallyCancelled && !pilotConfirmedCancellation) {
          const updated = await client.query<{ version: number }>(`
            UPDATE booking_schema.booking_holds
            SET state = 'CANCELLATION_REQUESTED', state_changed_at = clock_timestamp(),
                version = version + 1, updated_at = clock_timestamp()
            WHERE id = $1::uuid
            RETURNING version
          `, [hold.id]);
          const result: RequestCancellationResult = { holdId: hold.id, state: 'CANCELLATION_REQUESTED', slotId: hold.slot_id, correlationId: input.correlationId };
          await this.writeOutbox(client, 'booking.cancellation.requested.v1', input.correlationId, hold.id, updated.rows[0].version, { ...result, reasonCode: input.reasonCode ?? null });
          await this.writeAudit(client, 'OWNER', input.actor.sub, 'booking.cancellation_requested', hold.id, input.correlationId, { slotId: hold.slot_id, reasonCode: input.reasonCode ?? null });
          await this.completeIdempotency(client, scope, input.idempotencyKey, result, HttpStatus.OK);
          return result;
        }

        if (pilotConfirmedCancellation) {
          const appointmentAuthority = (await client.query<{id:string;version:number;status:string;lifecycle_state:string|null}>(`SELECT id,version,status,lifecycle_state FROM booking_schema.appointments WHERE hold_id=$1 FOR UPDATE`,[hold.id])).rows[0];
          if (!appointmentAuthority || appointmentAuthority.status !== 'CONFIRMED' || !['CONFIRMED','RESCHEDULE_PROPOSED'].includes(appointmentAuthority.lifecycle_state ?? '')) throw DomainErrors.bookingStateConflict();
          const proposalCandidate=(await client.query<{id:string;alternative_slot_id:string}>(`SELECT id,alternative_slot_id FROM booking_schema.alternative_swap_groups WHERE appointment_id=$1 AND state='PENDING'`,[appointmentAuthority.id])).rows[0];
          const slotIds=[hold.slot_id,...(proposalCandidate?[proposalCandidate.alternative_slot_id]:[])].sort();
          const lockedSlots=await client.query<{id:string;starts_at:Date;held_count:number}>(`SELECT id,starts_at,held_count FROM clinic_schema.appointment_slots WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE`,[slotIds]);
          const sourceSlot=lockedSlots.rows.find(row=>row.id===hold.slot_id);if(!sourceSlot)throw DomainErrors.bookingUnavailable();
          if(proposalCandidate){const proposal=(await client.query<{id:string}>(`SELECT id FROM booking_schema.alternative_swap_groups WHERE id=$1 AND state='PENDING' FOR UPDATE`,[proposalCandidate.id])).rows[0];if(proposal){const releasedTarget=await client.query(`UPDATE clinic_schema.appointment_slots SET held_count=held_count-1,status=CASE WHEN booked_count>=capacity THEN 'BOOKED' WHEN held_count-1>0 THEN 'LOCKED_BY_HOLD' ELSE 'AVAILABLE' END,version=version+1,updated_at=clock_timestamp() WHERE id=$1 AND held_count>0 RETURNING id`,[proposalCandidate.alternative_slot_id]);if(!releasedTarget.rows[0])throw DomainErrors.bookingStateConflict();await client.query("UPDATE booking_schema.alternative_swap_groups SET state='DECLINED',aggregate_version=aggregate_version+1,updated_at=clock_timestamp() WHERE id=$1",[proposal.id]);}}
          if (!canTransition('CONFIRMED', 'CANCELLATION_REQUESTED') || !canTransition('CANCELLATION_REQUESTED', 'RELEASED')) {
            throw DomainErrors.invalidTransition();
          }
          const appointment = await client.query<{ id: string; version: number; cancelled_at: Date; late_cancellation: boolean }>(`
            UPDATE booking_schema.appointments
            SET status = 'CANCELLED', lifecycle_state = 'CANCELLED_BY_USER',
                cancelled_by = 'OWNER', cancelled_by_actor_id = $2::uuid,
                cancelled_at = decision_time.value,
                late_cancellation = decision_time.value >= $3::timestamptz - interval '2 hours',
                cancellation_reason_code = $4,
                version = version + 1, updated_at = clock_timestamp()
            FROM (SELECT clock_timestamp() AS value) decision_time
            WHERE hold_id = $1::uuid AND status NOT IN ('CANCELLED', 'CLINIC_CANCELLED')
            RETURNING id, version, cancelled_at, late_cancellation
          `, [hold.id, input.actor.sub, sourceSlot.starts_at, input.reasonCode ?? null]);
          if (!appointment.rows[0]) throw DomainErrors.invalidTransition();

          const released = await client.query<{ id: string }>(`
            UPDATE clinic_schema.appointment_slots
            SET booked_count = booked_count - 1,
                status = CASE
                  WHEN booked_count - 1 >= capacity THEN 'BOOKED'
                  WHEN held_count > 0 THEN 'LOCKED_BY_HOLD'
                  ELSE 'AVAILABLE'
                END,
                version = version + 1,
                updated_at = clock_timestamp()
            WHERE id = $1::uuid AND booked_count > 0
            RETURNING id
          `, [hold.slot_id]);
          if (!released.rows[0]) throw DomainErrors.bookingUnavailable();

          const updated = await client.query<{ version: number }>(`
            UPDATE booking_schema.booking_holds
            SET state = 'RELEASED', confirmation_sla_expires_at = NULL,
                state_changed_at = clock_timestamp(), version = version + 1,
                updated_at = clock_timestamp()
            WHERE id = $1::uuid
            RETURNING version
          `, [hold.id]);
          const result: ReleaseHoldResult = { holdId: hold.id, state: 'RELEASED', slotId: hold.slot_id, correlationId: input.correlationId };
          await client.query(`
            INSERT INTO booking_schema.appointment_events
              (appointment_id, hold_id, event_type, actor_type, actor_id, correlation_id, payload_json)
            VALUES ($1::uuid, $2::uuid, 'CANCELLED', 'OWNER', $3::uuid, $4::uuid, $5::jsonb)
          `, [appointment.rows[0].id, hold.id, input.actor.sub, input.correlationId, JSON.stringify({ reasonCode: input.reasonCode ?? null })]);
          await this.writeOutbox(client, 'booking.hold.released.v1', input.correlationId, hold.id, updated.rows[0].version, {
            ...result, appointmentId: appointment.rows[0].id, reason: 'OWNER_CANCELLED', actorId: input.actor.sub,
            cancelledAt: appointment.rows[0].cancelled_at, lateCancellation: appointment.rows[0].late_cancellation,
          });
          await this.writeAudit(client, 'OWNER', input.actor.sub, 'booking.hold.released', hold.id, input.correlationId, {
            appointmentId: appointment.rows[0].id, slotId: hold.slot_id, reason: 'OWNER_CANCELLED', reasonCode: input.reasonCode ?? null,
            cancelledAt: appointment.rows[0].cancelled_at, lateCancellation: appointment.rows[0].late_cancellation,
          });
          await this.completeIdempotency(client, scope, input.idempotencyKey, result, HttpStatus.OK);
          return result;
        }

        const slotIds = [...new Set([hold.slot_id, hold.alternative_slot_id].filter(Boolean) as string[])].sort();
        const slots = await client.query<{ id: string; held_count: number; booked_count: number; capacity: number }>(`
          SELECT id, held_count, booked_count, capacity
          FROM clinic_schema.appointment_slots
          WHERE id = ANY($1::uuid[])
          ORDER BY id
          FOR UPDATE
        `, [slotIds]);
        if (slots.rows.length !== slotIds.length) throw DomainErrors.slotNotFound();

        const { now, expired } = await this.manualDeadline(client, hold.id);
        if (mvpScope.pilot && hold.state === 'MANUAL_CONFIRM_PENDING') {
          if (expired) return this.recordExpiryFailure(client, scope, input.idempotencyKey);
        } else if (hold.state === 'MANUAL_CONFIRM_PENDING' && hold.expires_at <= now) {
          throw DomainErrors.holdExpired();
        }
        if (!canTransition(hold.state, 'RELEASED')) throw DomainErrors.invalidTransition();

        await this.releaseSlotCounter(client, hold.slot_id);
        if (hold.alternative_slot_id) await this.releaseSlotCounter(client, hold.alternative_slot_id);
        const declinedSwapGroupId = hold.alternative_slot_id ? await this.finalizePendingAlternativeSwapGroup(client, hold.id, 'DECLINED') : null;

        const updated = await client.query<HoldRow>(`
          UPDATE booking_schema.booking_holds
          SET state = 'RELEASED',
              alternative_slot_id = NULL,
              alternative_expires_at = NULL,
              confirmation_sla_expires_at = NULL,
              state_changed_at = clock_timestamp(),
              version = version + 1,
              updated_at = clock_timestamp()
          WHERE id = $1::uuid
          RETURNING id, slot_id, owner_id, pet_id, state, expires_at, state_changed_at, version, created_at
        `, [hold.id]);
        const result: ReleaseHoldResult = { holdId: hold.id, state: 'RELEASED', slotId: hold.slot_id, correlationId: input.correlationId, swapGroupId: declinedSwapGroupId };
        await this.writeOutbox(client, 'booking.hold.released.v1', input.correlationId, hold.id, updated.rows[0].version, { ...result, swapGroupId: declinedSwapGroupId, reason: systemWorker ? 'SYSTEM_RELEASE' : 'OWNER_CANCELLED', actorId: input.actor.sub });
        await this.writeAudit(client, systemWorker ? 'SYSTEM_WORKER' : 'OWNER', input.actor.sub, 'booking.hold.released', hold.id, input.correlationId, { swapGroupId: declinedSwapGroupId, slotId: hold.slot_id, alternativeSlotId: hold.alternative_slot_id, reason: systemWorker ? 'SYSTEM_RELEASE' : 'OWNER_CANCELLED' });
        await this.completeIdempotency(client, scope, input.idempotencyKey, result, HttpStatus.OK);
        return result;
      });
      if (outcome instanceof DomainException) throw outcome;
      return outcome;
    } catch (error) {
      throw this.mapPgError(error);
    }
  }

  private async lockHoldAndSlot(client: PoolClient, holdId: string): Promise<LockedHoldAndSlot | undefined> {
    const result = await client.query<LockedHoldAndSlot>(`
      SELECT h.id AS hold_id, h.owner_id AS hold_owner_id, h.pet_id AS hold_pet_id,h.subject_kind AS hold_subject_kind,h.guest_context_id AS hold_guest_context_id,h.state AS hold_state,
             h.expires_at AS hold_expires_at, h.confirmation_sla_expires_at AS hold_confirmation_sla_expires_at,
             h.state_changed_at AS hold_state_changed_at, h.version AS hold_version, h.created_at AS hold_created_at,
             s.id AS slot_id, s.clinic_location_id, s.starts_at AS slot_starts_at, s.ends_at AS slot_ends_at,
             s.capacity AS slot_capacity, s.booked_count AS slot_booked_count, s.held_count AS slot_held_count,
             s.state AS slot_state, s.version AS slot_version
      FROM booking_schema.booking_holds h
      JOIN clinic_schema.appointment_slots s ON s.id = h.slot_id
      WHERE h.id = $1::uuid
      FOR UPDATE OF h
    `, [holdId]);
    return result.rows[0];
  }

  private async lockReleaseHold(client: PoolClient, holdId: string): Promise<ReleaseHoldRow | undefined> {
    const result = await client.query<ReleaseHoldRow>(`
      SELECT h.id, h.slot_id, h.owner_id, h.state, h.expires_at, h.alternative_slot_id,
             h.alternative_expires_at, h.version, s.starts_at AS slot_starts_at
      FROM booking_schema.booking_holds h
      JOIN clinic_schema.appointment_slots s ON s.id=h.slot_id
      WHERE h.id = $1::uuid
      FOR UPDATE OF h, s
    `, [holdId]);
    return result.rows[0];
  }

  private async findEarlierActionableQueueHold(
    client: PoolClient,
    hold: HoldRow,
    clinicLocationId: string,
    now: Date,
  ): Promise<string | undefined> {
    const result = await client.query<{ id: string }>(`
      SELECT h.id
      FROM booking_schema.booking_holds h
      JOIN clinic_schema.appointment_slots s ON s.id = h.slot_id
      WHERE s.clinic_location_id = $1::uuid
        AND h.state = 'MANUAL_CONFIRM_PENDING'
        AND h.confirmation_sla_expires_at > $2::timestamptz
        AND ($5::boolean OR h.expires_at > $2::timestamptz)
        AND (
          h.state_changed_at < $3::timestamptz
          OR (h.state_changed_at = $3::timestamptz AND h.id < $4::uuid)
        )
      ORDER BY h.state_changed_at ASC, h.id ASC
      LIMIT 1
    `, [clinicLocationId, now.toISOString(), hold.state_changed_at.toISOString(), hold.id, mvpScope.pilot]);
    return result.rows[0]?.id;
  }

  private toHold(row: LockedHoldAndSlot): HoldRow {
    return {
      id: row.hold_id,
      slot_id: row.slot_id,
      owner_id: row.hold_owner_id,
      pet_id:row.hold_pet_id,subject_kind:row.hold_subject_kind,guest_context_id:row.hold_guest_context_id,
      state: row.hold_state,
      expires_at: row.hold_expires_at,
      confirmation_sla_expires_at: row.hold_confirmation_sla_expires_at,
      state_changed_at: row.hold_state_changed_at,
      version: row.hold_version,
      created_at: row.hold_created_at,
    };
  }

  private toSlot(row: LockedHoldAndSlot): SlotRow {
    return { id: row.slot_id, clinic_location_id: row.clinic_location_id, starts_at: row.slot_starts_at, ends_at: row.slot_ends_at, capacity: row.slot_capacity, booked_count: row.slot_booked_count, held_count: row.slot_held_count, state: row.slot_state, version: row.slot_version };
  }

  private async releaseSlotCounter(client: PoolClient, slotId: string): Promise<void> {
    const released = await client.query<{ id: string }>(`
      UPDATE clinic_schema.appointment_slots
      SET held_count = held_count - 1,
          status = CASE
            WHEN booked_count >= capacity THEN 'BOOKED'
            WHEN held_count - 1 > 0 THEN 'LOCKED_BY_HOLD'
            ELSE 'AVAILABLE'
          END,
          version = version + 1,
          updated_at = clock_timestamp()
      WHERE id = $1::uuid AND held_count > 0
      RETURNING id
    `, [slotId]);
    if (!released.rows[0]) throw DomainErrors.bookingUnavailable();
  }

  private async markHoldExpired(client: PoolClient, hold: ReleaseHoldRow, correlationId: string, reason: string): Promise<void> {
    const expiredSwapGroupId = hold.alternative_slot_id ? await this.finalizePendingAlternativeSwapGroup(client, hold.id, 'EXPIRED') : null;
    const updated = await client.query<{ version: number }>(`
      UPDATE booking_schema.booking_holds
      SET state = 'EXPIRED', state_changed_at = clock_timestamp(), version = version + 1, updated_at = clock_timestamp()
      WHERE id = $1::uuid
      RETURNING version
    `, [hold.id]);
    await this.writeOutbox(client, 'booking.hold.expired.v1', correlationId, hold.id, updated.rows[0].version, { holdId: hold.id, slotId: hold.slot_id, swapGroupId: expiredSwapGroupId, reason });
    await this.writeAudit(client, 'SYSTEM', null, 'booking.hold.expired', hold.id, correlationId, { slotId: hold.slot_id, swapGroupId: expiredSwapGroupId, reason });
  }

  private async finalizePendingAlternativeSwapGroup(client: PoolClient, holdId: string, state: 'DECLINED' | 'EXPIRED'): Promise<string | null> {
    const updated = await client.query<{ id: string }>(`
      UPDATE booking_schema.alternative_swap_groups
      SET state = $2,
          aggregate_version = aggregate_version + 1,
          updated_at = clock_timestamp()
      WHERE original_hold_id = $1::uuid
        AND state = 'PENDING'
      RETURNING id
    `, [holdId, state]);
    return updated.rows[0]?.id ?? null;
  }

  private async expireLockedHold(client: PoolClient, hold: HoldRow, slot: SlotRow, correlationId: string, reason: string): Promise<void> {
    await this.releaseSlotCounter(client, slot.id);
    await this.markHoldExpired(client, { id: hold.id, slot_id: hold.slot_id, owner_id: hold.owner_id, state: hold.state, expires_at: hold.expires_at, alternative_slot_id: null, alternative_expires_at: null, version: hold.version }, correlationId, reason);
  }

  // Sample after both locks. Compare in PostgreSQL to retain sub-millisecond precision.
  private async manualDeadline(client: PoolClient, holdId: string) {
    const result = await client.query<{ now: Date; expired: boolean }>(`
      WITH instant AS (SELECT clock_timestamp() AS now)
      SELECT now, COALESCE(confirmation_sla_expires_at, expires_at) <= now AS expired
      FROM booking_schema.booking_holds CROSS JOIN instant WHERE id = $1::uuid
    `, [holdId]);
    return result.rows[0];
  }

  // Commit only the command receipt. The Pilot worker owns capacity and expiry events.
  private async recordExpiryFailure(client: PoolClient, scope: string, key: string): Promise<DomainException> {
    const error = DomainErrors.holdExpired();
    await this.completeIdempotency(client, scope, key, error.getResponse(), error.getStatus());
    return error;
  }

  private async dbNow(client: PoolClient): Promise<Date> {
    const result = await client.query<{ now: Date }>('SELECT clock_timestamp() AS now');
    return result.rows[0].now;
  }

  private async setInteractiveTransactionLimits(client: PoolClient): Promise<void> {
    await client.query("SET LOCAL lock_timeout = '50ms'");
    await client.query("SET LOCAL statement_timeout = '250ms'");
  }

  private async acquireClinicCommand(client: PoolClient, scope: string, key: string, evidence: ClinicReceiptEvidence) {
    // Operation and employee are already part of scope. Preserve the G-09 confirm format.
    const { holdId, expectedVersion, payload: { declineReason, requestedNote } } = evidence;
    const fingerprint = createHash('sha256')
      .update(JSON.stringify({ holdId, expectedVersion, declineReason, requestedNote, doctorSlotId: evidence.doctorSlotId })).digest('hex');
    return this.acquireIdempotency(client, scope, key, fingerprint, evidence);
  }

  private async verifyHistoricalCommand(client: PoolClient, row: IdempotencyRow, evidence: ClinicReceiptEvidence) {
    const body = row.response_body;
    if (row.response_status !== 200 || body?.holdId !== evidence.holdId || (evidence.doctorSlotId && body.slotId !== evidence.doctorSlotId)) throw DomainErrors.idempotencyPayloadConflict();
    // A successful command advanced the hold exactly once. The outbox also retained
    // the decline reason, which was intentionally omitted from the public response.
    const match = await client.query(`
      SELECT 1 FROM booking_schema.outbox_events
      WHERE aggregate_type = 'booking_hold' AND aggregate_id = $1::uuid
        AND aggregate_version = $2::bigint AND event_type = $3
        AND payload_json @> $4::jsonb AND payload_json @> $5::jsonb
      LIMIT 1
    `, [evidence.holdId, evidence.expectedVersion + 1, evidence.eventType,
      JSON.stringify(body), JSON.stringify(evidence.payload)]);
    if (!match.rowCount) throw DomainErrors.idempotencyPayloadConflict();
  }

  private async acquireIdempotency(client: PoolClient, scope: string, key: string, requestFingerprint: string, evidence?: ClinicReceiptEvidence): Promise<Record<string, unknown> | undefined> {
    const inserted = await client.query(`
      INSERT INTO booking_schema.idempotency_records (scope, idempotency_key, status, request_fingerprint)
      VALUES ($1, $2::uuid, 'PROCESSING', $3) ON CONFLICT (scope, idempotency_key) DO NOTHING
      RETURNING id
    `, [scope, key, requestFingerprint]);
    if (inserted.rows[0]) return undefined;
    const existing = await client.query<IdempotencyRow>(`
      SELECT status, response_status, response_body, request_fingerprint FROM booking_schema.idempotency_records
      WHERE scope = $1 AND idempotency_key = $2::uuid FOR UPDATE
    `, [scope, key]);
    if (!existing.rows[0]) throw DomainErrors.bookingUnavailable();
    const stored = existing.rows[0].request_fingerprint;
    if (stored != null && stored !== requestFingerprint && stored !== evidence?.previousConfirmFingerprint) {
      throw DomainErrors.idempotencyPayloadConflict();
    }
    if (existing.rows[0].status !== 'COMPLETED' || !existing.rows[0].response_body) throw DomainErrors.idempotencyInProgress();
    if (evidence && existing.rows[0].request_fingerprint == null) {
      await this.verifyHistoricalCommand(client, existing.rows[0], evidence);
    }
    if ((existing.rows[0].response_status ?? 200) >= 400) {
      const body = existing.rows[0].response_body as { code?: string; message?: string };
      throw new DomainException(existing.rows[0].response_status ?? 409, body.code ?? 'IDEMPOTENT_REQUEST_FAILED', body.message ?? 'Previous request failed');
    }
    return existing.rows[0].response_body;
  }

  private async completeIdempotency(client: PoolClient, scope: string, key: string, body: unknown, status: number): Promise<void> {
    await client.query(`
      UPDATE booking_schema.idempotency_records
      SET status = 'COMPLETED', response_status = $3, response_body = $4::jsonb, updated_at = clock_timestamp()
      WHERE scope = $1 AND idempotency_key = $2::uuid
    `, [scope, key, status, JSON.stringify(body)]);
  }

  private async writeOutbox(client: PoolClient, eventType: string, correlationId: string, aggregateId: string, aggregateVersion: number, payload: Record<string, unknown>): Promise<void> {
    await client.query(`
      INSERT INTO booking_schema.outbox_events (
        event_type, correlation_id, causation_id, traceparent,
        aggregate_type, aggregate_id, aggregate_version, payload_json, deduplication_key
      ) VALUES ($1, $2::uuid, $3::uuid, $4, 'booking_hold', $5::uuid, $6, $7::jsonb, $8)
    `, [
      eventType,
      correlationId,
      this.traceContext.getCausationId() ?? null,
      this.traceContext.getTraceparent() ?? null,
      aggregateId,
      aggregateVersion,
      JSON.stringify(payload),
      `${eventType}:${aggregateId}:${aggregateVersion}`,
    ]);
  }

  private async writeAudit(client: PoolClient, actorType: string, actorId: string | null, action: string, holdId: string, correlationId: string, payload: Record<string, unknown>): Promise<void> {
    await client.query(`
      INSERT INTO audit_schema.audit_log (actor_type, actor_id, action, aggregate_type, aggregate_id, correlation_id, payload_json)
      VALUES ($1, $2, $3, 'booking_hold', $4::uuid, $5::uuid, $6::jsonb)
    `, [actorType, actorId, action, holdId, correlationId, JSON.stringify(payload)]);
  }

  private mapPgError(error: unknown): unknown {
    if (error instanceof DomainException) return error;
    if (typeof error === 'object' && error !== null && 'code' in error) {
      const pgCode = String((error as { code?: unknown }).code);
      if (pgCode === '55P03' || pgCode === '57014') return DomainErrors.slotLockedRetry();
      if (pgCode === '23505') return DomainErrors.slotAlreadyTaken();
    }
    this.logger.error('Unexpected booking security error', error instanceof Error ? error.stack : undefined);
    return DomainErrors.bookingUnavailable();
  }
}
