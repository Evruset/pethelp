import {HttpStatus,Injectable} from '@nestjs/common';
import {Cron} from '@nestjs/schedule';
import {createHash,createHmac,randomBytes,randomUUID} from 'node:crypto';
import {DatabaseService} from '../database/database.service';
import {DomainException} from '../common/domain-error';
import {config} from '../config';
import {mvpScope} from '../config/mvp-scope.config';
import {PostgresRateLimitService} from '../platform/rate-limit/postgres-rate-limit.service';
import {BookingHoldCreationService} from '../booking-core/booking-hold-creation.service';
import {projectMvpBookingStatus,type HoldState} from '../booking-core/booking.types';
import {GuestContextDto,GuestCreateDto} from './guest-booking.dto';

type Context={id:string;clinic_id:string;clinic_location_id:string;service_id:string;expires_at:Date;created_at:Date;old_enough:boolean};
const invalid=()=>new DomainException(HttpStatus.NOT_FOUND,'GUEST_RECEIPT_INVALID','Guest request unavailable');
const RATE_SCOPE='00000000-0000-4000-8000-000000000000'; // Internal limiter namespace, never a clinic/business identity.
const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
@Injectable()
export class GuestBookingService {
 constructor(private readonly db:DatabaseService,private readonly core:BookingHoldCreationService,private readonly limiter:PostgresRateLimitService){}
 private source(ip:string){return createHmac('sha256',config.ownerPetIdempotencyHmacKey).update('guest-booking-ip:v1\0'+ip).digest('hex');}
 private actor(hash:string){return `${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-a${hash.slice(17,20)}-${hash.slice(20,32)}`;}
 private async limit(namespace:string,actorId:string,clinicId:string,locationId:string,limit:number,windowSeconds:number){
  try{const result=await this.limiter.consume({namespace,actorId,clinicId,locationId,policies:[{limit,windowSeconds}]});if(!result.allowed)throw new DomainException(429,'GUEST_RATE_LIMITED','Please retry later');}
  catch(error){if(error instanceof DomainException)throw error;throw new DomainException(503,'GUEST_TEMPORARILY_UNAVAILABLE','Please retry later');}
 }
 async sourceLimit(ip:string){await this.limit('guest.source-global.v1',this.actor(this.source(ip)),RATE_SCOPE,RATE_SCOPE,120,60);}
 async bootstrap(input:GuestContextDto,ip:string){
  if(!mvpScope.pilot)throw new DomainException(503,'GUEST_BOOKING_UNAVAILABLE','Guest booking unavailable');
  if(input.website)throw new DomainException(400,'INVALID_REQUEST','Invalid request');
  const source=this.source(ip);await this.sourceLimit(ip);await this.limit('guest.bootstrap-global.v1',this.actor(source),RATE_SCOPE,RATE_SCOPE,20,3600);
  await this.limit('guest.bootstrap-burst.v1',this.actor(source),RATE_SCOPE,RATE_SCOPE,5,60);
  const allowed=await this.db.query(`SELECT service.id FROM clinic_schema.clinic_services service
    JOIN clinic_schema.clinic_locations location ON location.id=service.clinic_location_id AND location.status='ACTIVE'
    JOIN clinic_schema.clinics clinic ON clinic.id=location.clinic_id AND clinic.status='ACTIVE'
    WHERE clinic.id=$1::uuid AND location.id=$2::uuid AND service.id=$3::uuid AND service.active=true`,[input.clinicId,input.locationId,input.serviceId]);
  if(!allowed.rows.length)throw new DomainException(404,'PUBLIC_BOOKING_CONTEXT_NOT_FOUND','Booking context unavailable');
  const token='gbr_'+randomBytes(32).toString('base64url');
  const result=await this.db.query<{expires_at:Date}>(`INSERT INTO booking_schema.guest_booking_contexts(clinic_id,clinic_location_id,service_id,receipt_hash,source_hash,expires_at)
    VALUES($1::uuid,$2::uuid,$3::uuid,$4,$5,clock_timestamp()+interval '15 minutes') RETURNING expires_at`,[input.clinicId,input.locationId,input.serviceId,digest(token),source]);
  return {receiptToken:token,idempotencyKey:randomUUID(),expiresAt:result.rows[0].expires_at.toISOString(),phoneVerified:false};
 }
 private async context(token:string):Promise<Context>{
  if(!/^gbr_[A-Za-z0-9_-]{43}$/.test(token))throw invalid();
  const r=await this.db.query<Context>(`SELECT id,clinic_id,clinic_location_id,service_id,expires_at,created_at,
    created_at<=clock_timestamp()-interval '1 second' AS old_enough FROM booking_schema.guest_booking_contexts
    WHERE receipt_hash=$1 AND revoked_at IS NULL AND expires_at>clock_timestamp()`,[digest(token)]);
  if(!r.rows[0])throw invalid();return r.rows[0];
 }
 async create(token:string,input:GuestCreateDto,idempotencyKey:string,correlationId:string,ip:string){
  const c=await this.context(token);if(!c.old_enough)throw new DomainException(429,'GUEST_TRY_LATER','Please retry shortly');
  await this.limit('guest.submit.v1',c.id,c.clinic_id,c.clinic_location_id,10,60);
  await this.limit('guest.submit-source.v1',this.actor(this.source(ip)),c.clinic_id,c.clinic_location_id,30,3600);
  if(c.clinic_id!==input.clinicId||c.clinic_location_id!==input.locationId||c.service_id!==input.serviceId)throw invalid();
  if(input.termsAcknowledged!==true||input.privacyAcknowledged!==true||input.termsVersion!=='GUEST_BOOKING_V1'||input.website)throw new DomainException(400,'INVALID_REQUEST','Invalid request');
  const contactName=input.contactName.trim(),petName=input.petName.trim();if(!contactName||!petName)throw new DomainException(400,'INVALID_REQUEST','Invalid request');
  const booking=await this.core.createGuestHold({guestContextId:c.id,guestDetails:{contactName,contactPhone:input.contactPhone,petName,petSpecies:input.petSpecies,termsVersion:input.termsVersion},slotId:input.slotId,expectedSlotVersion:input.expectedSlotVersion,clinicId:input.clinicId,locationId:input.locationId,serviceId:input.serviceId,idempotencyKey,correlationId});
  const current=await this.context(token);return {booking,receiptExpiresAt:current.expires_at.toISOString(),phoneVerified:false};
 }
 async read(token:string){
  const c=await this.context(token);await this.limit('guest.status.v1',c.id,c.clinic_id,c.clinic_location_id,60,60);
  const r=await this.db.query<{state:HoldState;id:string;slot_id:string;version:number;starts_at:Date;ends_at:Date;timezone:string;clinic_name:string;address:string;service_name:string;server_now:Date;declined:boolean;appointment_status:string|null}>(`
    SELECT h.id,h.state,h.slot_id,h.version,appointment.status AS appointment_status,slot.starts_at,slot.ends_at,clinic.timezone,clinic.public_name AS clinic_name,
      location.address,service.display_name AS service_name,clock_timestamp() AS server_now,
      EXISTS(SELECT 1 FROM audit_schema.audit_log audit WHERE audit.aggregate_id=h.id AND audit.action='booking.declined' AND audit.aggregate_type='booking_hold') AS declined
    FROM booking_schema.booking_holds h LEFT JOIN booking_schema.appointments appointment ON appointment.hold_id=h.id JOIN clinic_schema.appointment_slots slot ON slot.id=h.slot_id
    JOIN clinic_schema.clinic_locations location ON location.id=slot.clinic_location_id
    JOIN clinic_schema.clinics clinic ON clinic.id=location.clinic_id JOIN clinic_schema.clinic_services service ON service.id=slot.service_id
    WHERE h.guest_context_id=$1::uuid AND h.subject_kind='GUEST'`,[c.id]);
  const row=r.rows[0];if(!row)throw invalid();return {holdId:row.id,state:row.state,status:['CANCELLED','CLINIC_CANCELLED'].includes(row.appointment_status??'')?'CANCELLED':projectMvpBookingStatus(row.state,row.declined)??'UNKNOWN',aggregateVersion:row.version,slotId:row.slot_id,startsAt:row.starts_at.toISOString(),endsAt:row.ends_at.toISOString(),timezone:row.timezone,clinicName:row.clinic_name,address:row.address,serviceName:row.service_name,serverNow:row.server_now.toISOString(),receiptExpiresAt:c.expires_at.toISOString(),notificationDelivered:false};
 }
 async revoke(token:string){const c=await this.context(token);await this.db.query('UPDATE booking_schema.guest_booking_contexts SET revoked_at=clock_timestamp() WHERE id=$1::uuid',[c.id]);}
 // Technical retention bound: no booking/clinical transition is performed by redaction.
 @Cron('0 17 * * * *')
 async redactExpiredContact(){if(!config.workersEnabled)return;await this.db.query(`UPDATE booking_schema.guest_booking_contexts guest SET contact_name=NULL,contact_phone=NULL,pet_name=NULL,pet_species=NULL,redacted_at=clock_timestamp(),receipt_hash=encode(sha256(gen_random_uuid()::text::bytea),'hex'),source_hash=encode(sha256(gen_random_uuid()::text::bytea),'hex')
   WHERE guest.id IN(SELECT g.id FROM booking_schema.guest_booking_contexts g JOIN booking_schema.booking_holds h ON h.guest_context_id=g.id JOIN clinic_schema.appointment_slots slot ON slot.id=h.slot_id
     WHERE g.redacted_at IS NULL AND g.expires_at<clock_timestamp() AND slot.starts_at<clock_timestamp()-interval '30 days' ORDER BY g.id LIMIT 100)`);
  await this.db.query(`DELETE FROM booking_schema.guest_booking_contexts guest WHERE guest.id IN(SELECT g.id FROM booking_schema.guest_booking_contexts g WHERE g.expires_at<clock_timestamp()-interval '1 day' AND NOT EXISTS(SELECT 1 FROM booking_schema.booking_holds h WHERE h.guest_context_id=g.id) ORDER BY g.id LIMIT 100)`);
 }
}
