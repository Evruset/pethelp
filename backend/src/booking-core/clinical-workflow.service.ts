import {assertClinicalUnrestricted} from './clinical-restriction';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import { JwtPayload, Role } from '../auth/auth.types';
import { DatabaseService } from '../database/database.service';
import { ClinicEmployeeAccessService } from './clinic-employee-access.service';

export const CLINICAL_POLICY = 'CLINICAL_WORKFLOW_01';
export const INCOMPLETE_REASONS = ['OWNER_LEFT_EARLY','CONSULTATION_INTERRUPTED','EXAMINATION_NOT_POSSIBLE','OTHER_CLINICAL_INCOMPLETE'] as const;
export type PatientProof = { petId: string; attestationId: string; assignmentGeneration: number };
export type WorkflowCommand = { clinicId:string; locationId:string; appointmentId:string; expectedVersion:number; key:string; correlationId:string; actor:JwtPayload };
type Context = { id:string;hold_id:string;owner_id:string|null;pet_id:string|null;subject_kind:string;slot_id:string;clinic_location_id:string;clinic_id:string;status:string;lifecycle_state:string|null;hold_state:string;version:number;starts_at:Date;ends_at:Date;staff_id:string|null;doctor_id:string|null;specialty_id:string|null;resource_id:string|null };
type Assignment = { appointment_id:string;link_id:string;user_id:string;location_id:string;generation:number;active:boolean };
type Visit = { id:string;appointment_id:string;booking_hold_id:string;owner_id:string;pet_id:string;clinic_id:string;location_id:string;status:string;version:number;policy_revision:string;safety_restricted:boolean;started_at:Date|null;completed_at:Date|null;ended_at:Date|null };
export function clinicalWorkflowConfigured(env:NodeJS.ProcessEnv=process.env):boolean {
  if(env.CLINICAL_WORKFLOW_01!=='true'||env.NODE_ENV!=='test'||env.MVP_SCOPE_PROFILE!=='PILOT_V1')return false;
  try { const u=new URL(env.DATABASE_URL??''); return u.hostname==='127.0.0.1' && /^\/clinical_workflow_01_[a-f0-9]{32}$/.test(u.pathname) && !!u.port; } catch{return false;}
}
const hidden=()=>new NotFoundException({code:'CLINICAL_CONTEXT_NOT_FOUND'});
const conflict=(code:string)=>new ConflictException({code});

@Injectable()
export class ClinicalWorkflowService {
  constructor(private readonly db:DatabaseService,private readonly access:ClinicEmployeeAccessService){}
  private async transaction<T>(work:(client:PoolClient)=>Promise<T>):Promise<T>{
    try{return await this.db.withTransaction(async client=>{await client.query("SET LOCAL lock_timeout='1500ms'; SET LOCAL statement_timeout='8000ms'");return work(client);});}
    catch(error){if(['23505','23P01','55P03','40P01','57014'].includes(String((error as {code?:string})?.code)))throw conflict('CLINICAL_CONCURRENT_STATE_CONFLICT');throw error;}
  }
  async gate(client:PoolClient,write=true) {
    if(!clinicalWorkflowConfigured())throw hidden();
    const r=(await client.query<{admission_ready:boolean}>(`SELECT admission_ready FROM clinical_schema.workflow_environment WHERE singleton AND synthetic_marker='CLINICAL_WORKFLOW_01_SYNTHETIC' FOR SHARE`)).rows[0];
    if(!r || write&&!r.admission_ready)throw conflict('CLINICAL_WORKFLOW_ADMISSION_DISABLED');
  }
  private async context(client:PoolClient,id:string):Promise<Context> {
    // Same hold -> appointment order as canonical appointment lifecycle commands.
    const r=(await client.query<Context>(`SELECT a.id,a.hold_id,a.owner_id,a.pet_id,a.subject_kind,a.slot_id,a.clinic_location_id,a.status,a.lifecycle_state,a.version,h.state hold_state,l.clinic_id,s.starts_at,s.ends_at,s.staff_id,s.doctor_id,s.specialty_id,s.resource_id
      FROM booking_schema.appointments a JOIN booking_schema.booking_holds h ON h.id=a.hold_id JOIN clinic_schema.appointment_slots s ON s.id=a.slot_id JOIN clinic_schema.clinic_locations l ON l.id=a.clinic_location_id
      WHERE a.id=$1 FOR UPDATE OF h,a`,[id])).rows[0];
    if(!r)throw hidden(); return r;
  }
  private async scope(client:PoolClient,c:Context,actor:JwtPayload,admin:boolean|'admin-only'=false) {
    if(admin&&!actor.roles.some(r=>r===Role.CLINIC_ADMIN||r===Role.CLINIC_RECEPTIONIST))throw hidden();
    if(!admin&&!actor.roles.includes(Role.CLINIC_VETERINARIAN))throw hidden();
    await this.access.assertExactClinicLocationMembership(client,actor,c.clinic_id,c.clinic_location_id);
    const role=admin==='admin-only'?['CLINIC_ADMIN']:admin?['CLINIC_ADMIN','CLINIC_RECEPTIONIST']:['CLINIC_VETERINARIAN'];
    const r=await client.query(`SELECT employee_id FROM clinic_schema.employee_location_memberships WHERE employee_id=$1 AND clinic_location_id=$2 AND role=ANY($3::text[]) AND active AND revoked_at IS NULL FOR SHARE`,[actor.sub,c.clinic_location_id,role]);
    if(!r.rows[0])throw hidden();
  }
  private async assignment(client:PoolClient,c:Context):Promise<Assignment> {
    const a=(await client.query<Assignment>('SELECT * FROM clinical_schema.appointment_assignments WHERE appointment_id=$1 FOR UPDATE',[c.id])).rows[0];
    if(!a?.active)throw hidden(); return a;
  }
  private async link(client:PoolClient,id:string,c:Context) {
    const r=(await client.query<{id:string;user_id:string;staff_id:string;doctor_id:string;specialty_id:string}>(`SELECT i.id,i.user_id,i.staff_id,i.doctor_id,d.specialty_id FROM clinical_schema.doctor_identity_links i
      JOIN catalog_schema.doctors d ON d.id=i.doctor_id AND d.clinic_location_id=i.location_id
      JOIN clinic_schema.clinic_staff st ON st.id=i.staff_id AND st.clinic_location_id=i.location_id
      JOIN clinic_schema.employee_location_memberships m ON m.employee_id=i.user_id AND m.clinic_location_id=i.location_id
      WHERE i.id=$1 AND i.location_id=$2 AND i.active AND st.active AND st.role='VETERINARIAN'
      AND m.active AND m.revoked_at IS NULL AND m.role='CLINIC_VETERINARIAN'
      AND i.verification_source='SYNTHETIC_FIXTURE' FOR SHARE OF i,st,m,d`,[id,c.clinic_location_id])).rows[0];
    if(!r)throw hidden();return r;
  }
  private async eligible(client:PoolClient,linkId:string,c:Context,actualStart=false) {
    const link=await this.link(client,linkId,c);
    // Global verified authenticated identity serializes across locations, not doctor catalogue IDs.
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,731))',[link.user_id]);
    if(c.doctor_id&&c.doctor_id!==link.doctor_id||c.specialty_id&&c.specialty_id!==link.specialty_id)throw conflict('CLINICAL_SLOT_DOCTOR_INCOMPATIBLE');
    if(c.staff_id&&c.staff_id!==link.staff_id)throw conflict('CLINICAL_SLOT_STAFF_INCOMPATIBLE');
    const shift=await client.query(`SELECT id FROM clinic_schema.doctor_shifts WHERE staff_id=$1 AND doctor_id=$2 AND clinic_location_id=$3 AND status='PUBLISHED' AND starts_at<=$4 AND ends_at>=$5
      AND (NOT $6::boolean OR (starts_at<=clock_timestamp() AND ends_at>clock_timestamp())) FOR SHARE`,[link.staff_id,link.doctor_id,c.clinic_location_id,c.starts_at,c.ends_at,actualStart]);
    if(!shift.rows[0])throw conflict('CLINICAL_SHIFT_INELIGIBLE');
    if(c.resource_id) { const resource=await client.query('SELECT id FROM clinic_schema.clinic_resources WHERE id=$1 AND clinic_location_id=$2 AND active FOR SHARE',[c.resource_id,c.clinic_location_id]);if(!resource.rows[0])throw conflict('CLINICAL_RESOURCE_INELIGIBLE'); }
    const overlap=await client.query(`SELECT appointment_id FROM clinical_schema.appointment_assignments WHERE user_id=$1 AND active AND appointment_id<>$2 AND tstzrange(planned_start,planned_end,'[)') && tstzrange($3::timestamptz,$4::timestamptz,'[)')`,[link.user_id,c.id,c.starts_at,c.ends_at]);
    if(overlap.rows[0])throw conflict('CLINICAL_ASSIGNMENT_OVERLAP');return link;
  }
  private async currentWriter(client:PoolClient,c:Context,actor:JwtPayload,document=false) {
    await this.scope(client,c,actor);const a=await this.assignment(client,c);
    const delegation=document?(await client.query<{user_id:string}>(`SELECT user_id FROM clinical_schema.document_delegations WHERE visit_id=(SELECT id FROM clinical_schema.visits WHERE appointment_id=$1) FOR UPDATE`,[c.id])).rows[0]:null;
    if(delegation ? delegation.user_id!==actor.sub : a.user_id!==actor.sub)throw hidden();
    if(!delegation)await this.link(client,a.link_id,c);
    if(delegation) {
      const l=(await client.query<{id:string}>(`SELECT id FROM clinical_schema.doctor_identity_links WHERE user_id=$1 AND location_id=$2 AND active`,[actor.sub,c.clinic_location_id])).rows[0];if(!l)throw hidden();await this.link(client,l.id,c);
    }
    return a;
  }
  private async proof(client:PoolClient,c:Context,a:Assignment,actor:JwtPayload,p?:PatientProof) {
    if(!p||p.petId!==c.pet_id||p.assignmentGeneration!==a.generation)throw hidden();
    const r=await client.query(`SELECT id FROM clinical_schema.patient_attestations WHERE id=$1 AND appointment_id=$2 AND pet_id=$3 AND actor_id=$4 AND assignment_generation=$5 AND expires_at>clock_timestamp()`,[p.attestationId,c.id,c.pet_id,actor.sub,a.generation]);
    if(!r.rows[0])throw hidden();
  }
  private confirmed(c:Context) { if(c.subject_kind!=='OWNER'||!c.owner_id||!c.pet_id)throw conflict('VERIFIED_PATIENT_REQUIRED');if(c.hold_state!=='CONFIRMED'||c.status!=='CONFIRMED'||c.lifecycle_state!=='CONFIRMED')throw conflict('CLINICAL_APPOINTMENT_STATE_CONFLICT'); }
  private checkInput(i:WorkflowCommand,c:Context) {if(i.clinicId!==c.clinic_id||i.locationId!==c.clinic_location_id)throw hidden();}
  private async replay(client:PoolClient,i:WorkflowCommand,action:string,payload:unknown) {
    const scope=`clinical.${action}:${i.actor.sub}:${i.appointmentId}`;
    const fingerprint=createHash('sha256').update(JSON.stringify({version:i.expectedVersion,payload})).digest('hex');
    const r=(await client.query<{request_fingerprint:string;response_body:unknown;status:string}>(`SELECT request_fingerprint,response_body,status FROM booking_schema.idempotency_records WHERE scope=$1 AND idempotency_key=$2 FOR UPDATE`,[scope,i.key])).rows[0];
    if(r){if(r.request_fingerprint!==fingerprint)throw conflict('IDEMPOTENCY_CONFLICT');if(r.status!=='COMPLETED')throw conflict('IDEMPOTENCY_IN_PROGRESS');return{scope,fingerprint,response:r.response_body};}return{scope,fingerprint,response:null};
  }
  private async finish(client:PoolClient,i:WorkflowCommand,action:string,replay:{scope:string;fingerprint:string},result:Record<string,unknown>,version:number) {
    await client.query(`INSERT INTO booking_schema.idempotency_records(scope,idempotency_key,status,request_fingerprint,response_status,response_body) VALUES($1,$2,'COMPLETED',$3,200,$4::jsonb)`,[replay.scope,i.key,replay.fingerprint,JSON.stringify(result)]);
    await this.evidence(client,action,i.appointmentId,version,i.actor.sub,i.correlationId,i.key);return result;
  }
  private async evidence(client:PoolClient,action:string,id:string,version:number,actor:string,correlation:string,key:string) {
    await client.query(`INSERT INTO audit_schema.audit_log(actor_type,actor_id,action,aggregate_type,aggregate_id,correlation_id,payload_json) VALUES('CLINIC_EMPLOYEE',$1,$2,'clinical_workflow',$3,$4,'{}')`,[actor,`clinical.${action}`,id,correlation]);
    await client.query(`INSERT INTO booking_schema.outbox_events(event_type,correlation_id,aggregate_type,aggregate_id,aggregate_version,payload_json,deduplication_key) VALUES($1,$2,'clinical_workflow',$3,$4,'{}',$5)`,[`clinical.${action}`,correlation,id,version,`clinical.${action}:${id}:${key}`]);
  }
  async assign(i:WorkflowCommand,linkId:string,reason:string) {
    this.reason(reason);return this.transaction(async client=>{
      await this.gate(client);const c=await this.context(client,i.appointmentId);this.checkInput(i,c);await this.scope(client,c,i.actor,true);
      const r=await this.replay(client,i,'assign',{linkId,reason});if(r.response)return r.response;
      this.confirmed(c);if((await client.query('SELECT id FROM clinical_schema.visits WHERE appointment_id=$1',[c.id])).rows[0])throw conflict('CLINICAL_HANDOFF_REQUIRED');
      const old=(await client.query<Assignment>('SELECT * FROM clinical_schema.appointment_assignments WHERE appointment_id=$1 FOR UPDATE',[c.id])).rows[0];
      if((old?.generation??0)!==i.expectedVersion)throw conflict('CLINICAL_ASSIGNMENT_VERSION_CONFLICT');
      const l=await this.eligible(client,linkId,c);const generation=(old?.generation??0)+1;
      await client.query(`INSERT INTO clinical_schema.appointment_assignments(appointment_id,link_id,user_id,location_id,planned_start,planned_end,generation) VALUES($1,$2,$3,$4,$5,$6,$7)
        ON CONFLICT(appointment_id) DO UPDATE SET link_id=EXCLUDED.link_id,user_id=EXCLUDED.user_id,generation=EXCLUDED.generation,active=true,planned_start=EXCLUDED.planned_start,planned_end=EXCLUDED.planned_end`,[c.id,l.id,l.user_id,c.clinic_location_id,c.starts_at,c.ends_at,generation]);
      await client.query(`INSERT INTO clinical_schema.assignment_history(appointment_id,generation,previous_user_id,user_id,actor_id,reason) VALUES($1,$2,$3,$4,$5,$6)`,[c.id,generation,old?.user_id??null,l.user_id,i.actor.sub,reason]);
      return this.finish(client,i,'assign',r,{appointmentId:c.id,userId:l.user_id,assignmentGeneration:generation},generation);
    });
  }
  async attest(i:WorkflowCommand,petId:string) {return this.transaction(async client=>{
    await this.gate(client);const c=await this.context(client,i.appointmentId);this.checkInput(i,c);const a=await this.currentWriter(client,c,i.actor,true);
    if(c.pet_id!==petId||a.generation!==i.expectedVersion)throw hidden();
    const r=await this.replay(client,i,'attest',{petId});if(r.response)return r.response;
    const proof=(await client.query<{id:string;expires_at:Date}>(`INSERT INTO clinical_schema.patient_attestations(appointment_id,pet_id,actor_id,assignment_generation) VALUES($1,$2,$3,$4) RETURNING id,expires_at`,[c.id,petId,i.actor.sub,a.generation])).rows[0];
    return this.finish(client,i,'attest',r,{petId,attestationId:proof.id,assignmentGeneration:a.generation,expiresAt:proof.expires_at.toISOString()},1);
  });}
  async start(i:WorkflowCommand,p:PatientProof) {return this.transaction(async client=>{
    await this.gate(client);const c=await this.context(client,i.appointmentId);this.checkInput(i,c);const a=await this.currentWriter(client,c,i.actor);
    const r=await this.replay(client,i,'start',p);if(r.response)return r.response;await this.proof(client,c,a,i.actor,p);
    this.confirmed(c);if(a.generation!==i.expectedVersion)throw conflict('CLINICAL_ASSIGNMENT_VERSION_CONFLICT');
    await this.eligible(client,a.link_id,c,true);
    const window=(await client.query(`SELECT 1 WHERE clock_timestamp()>=$1 AND clock_timestamp()<$2`,[c.starts_at,c.ends_at])).rows[0];if(!window)throw conflict('CLINICAL_START_WINDOW');
    if((await client.query(`SELECT id FROM clinical_schema.visits WHERE active_user_id=$1 AND status='IN_PROGRESS'`,[i.actor.sub])).rows[0])throw conflict('CLINICAL_ENCOUNTER_ALREADY_ACTIVE');
    const v=(await client.query<Visit>(`WITH instant AS (SELECT clock_timestamp() t) INSERT INTO clinical_schema.visits(appointment_id,booking_hold_id,owner_id,pet_id,clinic_id,location_id,slot_id,status,completed_at,completed_by,started_at,started_by,active_user_id,policy_revision,patient_attestation_id,created_at)
      SELECT $1,$2,$3,$4,$5,$6,$7,'IN_PROGRESS',NULL,NULL,instant.t,$8,$8,$9,$10,instant.t FROM instant RETURNING *`,[c.id,c.hold_id,c.owner_id,c.pet_id,c.clinic_id,c.clinic_location_id,c.slot_id,i.actor.sub,CLINICAL_POLICY,p.attestationId])).rows[0];
    return this.finish(client,i,'start',r,this.visitView(v),v.version);
  });}
  async terminal(i:WorkflowCommand,p:PatientProof,incomplete?:{reason:string;explanation?:string}) {return this.transaction(async client=>{
    await this.gate(client);const c=await this.context(client,i.appointmentId);this.checkInput(i,c);const a=await this.currentWriter(client,c,i.actor);
    const action=incomplete?'incomplete':'complete';const r=await this.replay(client,i,action,{p,incomplete:incomplete??null});if(r.response)return r.response;await this.proof(client,c,a,i.actor,p);
    const v=(await client.query<Visit>('SELECT * FROM clinical_schema.visits WHERE appointment_id=$1 FOR UPDATE',[c.id])).rows[0];
    if(!v||v.policy_revision!==CLINICAL_POLICY||v.status!=='IN_PROGRESS'||v.safety_restricted||!v.started_at||v.version!==i.expectedVersion)throw conflict('CLINICAL_VISIT_VERSION_OR_STATE_CONFLICT');
    this.confirmed(c);
    if(incomplete&&(!(INCOMPLETE_REASONS as readonly string[]).includes(incomplete.reason)||(incomplete.reason==='OTHER_CLINICAL_INCOMPLETE'&&!incomplete.explanation?.trim())))throw new BadRequestException({code:'INVALID_INCOMPLETE_REASON'});
    if(incomplete?.explanation)this.reason(incomplete.explanation);
    const status=incomplete?'INCOMPLETE':'COMPLETED';
    const updated=(await client.query<Visit>(`WITH instant AS (SELECT clock_timestamp() t) UPDATE clinical_schema.visits AS v SET status=$2,active_user_id=NULL,ended_at=instant.t,ended_by=$3,completed_at=CASE WHEN $2='COMPLETED' THEN instant.t END,completed_by=CASE WHEN $2='COMPLETED' THEN $3::uuid END,incomplete_reason=$4,incomplete_explanation=$5,version=version+1 FROM instant WHERE v.id=$1 RETURNING v.*`,[v.id,status,i.actor.sub,incomplete?.reason??null,incomplete?.explanation??null])).rows[0];
    await client.query(`UPDATE booking_schema.appointments SET status=$2,lifecycle_state=NULL,version=version+1,updated_at=clock_timestamp() WHERE id=$1`,[c.id,status]);
    if(!incomplete)await client.query(`UPDATE booking_schema.booking_holds SET state='COMPLETED',version=version+1,state_changed_at=clock_timestamp(),updated_at=clock_timestamp() WHERE id=$1`,[c.hold_id]);
    return this.finish(client,i,action,r,this.visitView(updated),updated.version);
  });}
  async authorizeDocument(client:PoolClient,visitId:string,actor:JwtPayload,write:boolean,p?:PatientProof,publish=false):Promise<Visit> {
    const initial=(await client.query<Visit>('SELECT * FROM clinical_schema.visits WHERE id=$1',[visitId])).rows[0];if(!initial)throw hidden();
    const c=await this.context(client,initial.appointment_id);
    const a=await this.currentWriter(client,c,actor,true);
    const v=(await client.query<Visit>('SELECT * FROM clinical_schema.visits WHERE id=$1 FOR UPDATE',[visitId])).rows[0];
    if(v.pet_id!==c.pet_id||v.owner_id!==c.owner_id||v.booking_hold_id!==c.hold_id||v.clinic_id!==c.clinic_id||v.location_id!==c.clinic_location_id)throw hidden();
    if(v.policy_revision!==CLINICAL_POLICY)throw conflict('LEGACY_CLINICAL_WRITE_REQUIRES_SEPARATE_AUTHORITY');
    await assertClinicalUnrestricted(client,visitId,write);
    if(write&&v.status==='INCOMPLETE')throw conflict('INCOMPLETE_DOCUMENT_POLICY_NOT_APPROVED');
    if(write){await this.gate(client);await this.proof(client,c,a,actor,p);await client.query("SELECT set_config('app.clinical_editor_id',$1,true)",[actor.sub]);}
    if(publish&&v.status!=='COMPLETED')throw conflict('CLINICAL_PUBLICATION_COMPLETED_REQUIRED');return v;
  }
  async transfer(i:WorkflowCommand,kind:'HANDOFF'|'DOCUMENT_DELEGATION',linkId:string,reason:string) {
    this.reason(reason);return this.transaction(async client=>{
      await this.gate(client);const c=await this.context(client,i.appointmentId);this.checkInput(i,c);await this.scope(client,c,i.actor,'admin-only');
      if(!i.actor.roles.includes(Role.CLINIC_ADMIN))throw hidden();
      const a=await this.assignment(client,c);
      const r=await this.replay(client,i,'transfer',{kind,linkId,reason});if(r.response)return r.response;
      if(a.generation!==i.expectedVersion)throw conflict('CLINICAL_ASSIGNMENT_VERSION_CONFLICT');
      const v=(await client.query<Visit>('SELECT * FROM clinical_schema.visits WHERE appointment_id=$1 FOR UPDATE',[c.id])).rows[0];
      if(!v||v.safety_restricted||v.policy_revision!==CLINICAL_POLICY||kind==='HANDOFF'&&v.status!=='IN_PROGRESS'||kind==='DOCUMENT_DELEGATION'&&v.status!=='COMPLETED')throw conflict('CLINICAL_TRANSFER_STATE');
      const l=await this.link(client,linkId,c);if(l.user_id===a.user_id)throw conflict('CLINICAL_TRANSFER_SAME_DOCTOR');
      const t=(await client.query<{id:string}>(`INSERT INTO clinical_schema.clinical_transfers(appointment_id,kind,target_link_id,assignment_generation,initiated_by,reason) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,[c.id,kind,l.id,a.generation,i.actor.sub,reason])).rows[0];
      return this.finish(client,i,'transfer',r,{transferId:t.id,kind,state:'PENDING'},1);
    });
  }
  async accept(i:WorkflowCommand,transferId:string,petId:string) {return this.transaction(async client=>{
    await this.gate(client);const c=await this.context(client,i.appointmentId);this.checkInput(i,c);await this.scope(client,c,i.actor);
    const a=await this.assignment(client,c);const t=(await client.query<{id:string;kind:string;target_link_id:string;assignment_generation:number;accepted_at:Date|null;cancelled_at:Date|null;reason:string}>(`SELECT * FROM clinical_schema.clinical_transfers WHERE id=$1 AND appointment_id=$2 FOR UPDATE`,[transferId,c.id])).rows[0];if(!t||c.pet_id!==petId)throw hidden();
    const l=await this.link(client,t.target_link_id,c);if(l.user_id!==i.actor.sub)throw hidden();
    const r=await this.replay(client,i,'accept',{transferId,petId});if(r.response)return r.response;
    if(t.accepted_at||t.cancelled_at||t.assignment_generation!==a.generation||a.generation!==i.expectedVersion)throw conflict('CLINICAL_TRANSFER_STALE');
    const v=(await client.query<Visit>('SELECT * FROM clinical_schema.visits WHERE appointment_id=$1 FOR UPDATE',[c.id])).rows[0];if(!v||v.safety_restricted)throw hidden();
    if(t.kind==='HANDOFF') {
      if(v.status!=='IN_PROGRESS')throw conflict('CLINICAL_TRANSFER_STATE');await this.eligible(client,l.id,c);
      if((await client.query(`SELECT id FROM clinical_schema.visits WHERE status='IN_PROGRESS' AND active_user_id=$1`,[i.actor.sub])).rows[0])throw conflict('CLINICAL_ENCOUNTER_ALREADY_ACTIVE');
      await client.query(`UPDATE clinical_schema.appointment_assignments SET link_id=$2,user_id=$3,generation=generation+1 WHERE appointment_id=$1`,[c.id,l.id,l.user_id]);
      await client.query(`INSERT INTO clinical_schema.assignment_history(appointment_id,generation,previous_user_id,user_id,actor_id,reason) VALUES($1,$2,$3,$4,$4,$5)`,[c.id,a.generation+1,a.user_id,l.user_id,t.reason]);
      await client.query(`UPDATE clinical_schema.visits SET active_user_id=$2,version=version+1 WHERE id=$1`,[v.id,l.user_id]);
    } else {
      if(v.status!=='COMPLETED'||(await client.query("SELECT id FROM clinical_schema.visit_results WHERE visit_id=$1 AND status='PUBLISHED'",[v.id])).rows[0])throw conflict('CLINICAL_DELEGATION_UNPUBLISHED_ONLY');
      await client.query('UPDATE clinical_schema.appointment_assignments SET generation=generation+1 WHERE appointment_id=$1',[c.id]);
      await client.query(`INSERT INTO clinical_schema.assignment_history(appointment_id,generation,previous_user_id,user_id,actor_id,reason) VALUES($1,$2,$3,$3,$4,$5)`,[c.id,a.generation+1,a.user_id,i.actor.sub,t.reason]);
      await client.query(`INSERT INTO clinical_schema.document_delegations(visit_id,user_id,transfer_id,generation) VALUES($1,$2,$3,1) ON CONFLICT(visit_id) DO UPDATE SET user_id=EXCLUDED.user_id,transfer_id=EXCLUDED.transfer_id,generation=clinical_schema.document_delegations.generation+1`,[v.id,l.user_id,t.id]);
    }
    await client.query(`UPDATE clinical_schema.clinical_transfers SET accepted_at=clock_timestamp(),accepted_by=$2 WHERE id=$1`,[t.id,i.actor.sub]);
    return this.finish(client,i,'accept',r,{transferId:t.id,state:'ACCEPTED',assignmentGeneration:a.generation+1},1);
  });}
  async overview(clinicId:string,locationId:string,appointmentId:string,actor:JwtPayload) {return this.transaction(async client=>{
    await this.gate(client,false);const c=await this.context(client,appointmentId);if(c.clinic_id!==clinicId||c.clinic_location_id!==locationId)throw hidden();
    const admin=actor.roles.some(r=>r===Role.CLINIC_ADMIN||r===Role.CLINIC_RECEPTIONIST);await this.scope(client,c,actor,admin);
    if(!admin)await this.currentWriter(client,c,actor,true);
    const a=(await client.query<Assignment>(`SELECT * FROM clinical_schema.appointment_assignments WHERE appointment_id=$1`,[c.id])).rows[0];
    const v=(await client.query<Visit>(`SELECT * FROM clinical_schema.visits WHERE appointment_id=$1`,[c.id])).rows[0];
    const result=(await client.query<{status:string}>(`SELECT status FROM clinical_schema.visit_results WHERE visit_id=$1`,[v?.id??null])).rows[0];
    const doctors=admin?(await client.query(`SELECT i.id AS "linkId",st.display_name AS "displayName" FROM clinical_schema.doctor_identity_links i JOIN clinic_schema.clinic_staff st ON st.id=i.staff_id JOIN catalog_schema.doctors d ON d.id=i.doctor_id JOIN clinic_schema.employee_location_memberships m ON m.employee_id=i.user_id AND m.clinic_location_id=i.location_id
      WHERE i.location_id=$1 AND i.active AND i.verification_source='SYNTHETIC_FIXTURE' AND st.active AND st.role='VETERINARIAN' AND m.active AND m.revoked_at IS NULL AND m.role='CLINIC_VETERINARIAN'
      AND ($9::boolean OR (($2::uuid IS NULL OR i.staff_id=$2) AND ($6::uuid IS NULL OR i.doctor_id=$6) AND ($7::uuid IS NULL OR d.specialty_id=$7) AND EXISTS(SELECT 1 FROM clinic_schema.doctor_shifts sh WHERE sh.staff_id=i.staff_id AND sh.doctor_id=i.doctor_id AND sh.clinic_location_id=i.location_id AND sh.status='PUBLISHED' AND sh.starts_at<=$3 AND sh.ends_at>=$4)
      AND ($8::uuid IS NULL OR EXISTS(SELECT 1 FROM clinic_schema.clinic_resources cr WHERE cr.id=$8 AND cr.clinic_location_id=$1 AND cr.active))
      AND NOT EXISTS(SELECT 1 FROM clinical_schema.appointment_assignments aa WHERE aa.user_id=i.user_id AND aa.active AND aa.appointment_id<>$5 AND tstzrange(aa.planned_start,aa.planned_end,'[)') && tstzrange($3::timestamptz,$4::timestamptz,'[)')))) ORDER BY st.display_name LIMIT 100`,[locationId,c.staff_id,c.starts_at,c.ends_at,c.id,c.doctor_id,c.specialty_id,c.resource_id,v?.status==='COMPLETED'])).rows:[];
    const assigned=a?(await client.query<{display_name:string}>('SELECT st.display_name FROM clinical_schema.doctor_identity_links i JOIN clinic_schema.clinic_staff st ON st.id=i.staff_id WHERE i.id=$1 AND i.active',[a.link_id])).rows[0]:null;
    const now=(await client.query<{now:Date}>('SELECT clock_timestamp() now')).rows[0].now;
    const escalation=v?(await client.query<{created_at:Date}>(`SELECT created_at FROM clinical_schema.documentation_escalations WHERE visit_id=$1 ORDER BY created_at DESC LIMIT 1`,[v.id])).rows[0]:null;
    return{safetyRestricted:v?.safety_restricted??false,restrictionGeneration:(v as any)?.restriction_generation??0,serverNow:now.toISOString(),scheduledEnd:c.ends_at.toISOString(),appointmentVersion:c.version,unpublishedAgeSeconds:v?.ended_at&&result?.status!=='PUBLISHED'?Math.max(0,Math.floor((now.getTime()-v.ended_at.getTime())/1000)):null,escalatedAt:escalation?.created_at.toISOString()??null,appointmentId:c.id,petId:c.pet_id,bookingState:c.hold_state,appointmentState:c.status,visitState:v?.status??'NOT_STARTED',documentState:result?.status??'NOT_CREATED',visitId:v?.id??null,visitVersion:v?.version??null,assignmentGeneration:a?.generation??0,assignedDoctor:assigned?.display_name??null,doctors,assignmentWarning:!a&&c.starts_at<=now,startedAt:v?.started_at?.toISOString()??null,endedAt:v?.ended_at?.toISOString()??null};
  });}
  async escalate(i:WorkflowCommand,reason:string){this.reason(reason);return this.transaction(async client=>{
    await this.gate(client);const c=await this.context(client,i.appointmentId);this.checkInput(i,c);await this.scope(client,c,i.actor,true);
    const r=await this.replay(client,i,'escalate',{reason});if(r.response)return r.response;
    const v=(await client.query<Visit>('SELECT * FROM clinical_schema.visits WHERE appointment_id=$1 FOR UPDATE',[c.id])).rows[0];
    if(!v||v.status==='IN_PROGRESS'||v.version!==i.expectedVersion||(await client.query("SELECT id FROM clinical_schema.visit_results WHERE visit_id=$1 AND status='PUBLISHED'",[v.id])).rows[0])throw conflict('CLINICAL_ESCALATION_STATE');
    const e=(await client.query<{id:string;created_at:Date}>(`INSERT INTO clinical_schema.documentation_escalations(visit_id,actor_id,reason) VALUES($1,$2,$3) RETURNING id,created_at`,[v.id,i.actor.sub,reason])).rows[0];
    return this.finish(client,i,'escalate',r,{escalationId:e.id,escalatedAt:e.created_at.toISOString()},1);
  });}
  async cancelTransfer(i:WorkflowCommand,transferId:string,reason:string){this.reason(reason);return this.transaction(async client=>{
    await this.gate(client);const c=await this.context(client,i.appointmentId);this.checkInput(i,c);await this.scope(client,c,i.actor,'admin-only');if(!i.actor.roles.includes(Role.CLINIC_ADMIN))throw hidden();
    const r=await this.replay(client,i,'cancel-transfer',{transferId,reason});if(r.response)return r.response;
    const a=await this.assignment(client,c);if(a.generation!==i.expectedVersion)throw conflict('CLINICAL_TRANSFER_STALE');
    const t=(await client.query(`UPDATE clinical_schema.clinical_transfers SET cancelled_at=clock_timestamp(),cancelled_by=$3,cancellation_reason=$4 WHERE id=$1 AND appointment_id=$2 AND accepted_at IS NULL AND cancelled_at IS NULL RETURNING id`,[transferId,c.id,i.actor.sub,reason])).rows[0];if(!t)throw conflict('CLINICAL_TRANSFER_STATE');
    return this.finish(client,i,'cancel-transfer',r,{transferId,state:'CANCELLED'},1);
  });}
  async pending(clinicId:string,locationId:string,actor:JwtPayload){return this.transaction(async client=>{
    await this.gate(client,false);
    if(actor.roles.some(r=>r===Role.CLINIC_ADMIN||r===Role.CLINIC_RECEPTIONIST)){
      await this.scope(client,{clinic_id:clinicId,clinic_location_id:locationId} as Context,actor,true);
      return(await client.query(`SELECT a.id AS "appointmentId",p.name AS "patientName",CASE WHEN v.id IS NULL THEN 'UNASSIGNED' ELSE 'UNPUBLISHED' END kind,
        CASE WHEN dd.user_id IS NOT NULL THEN CASE WHEN EXISTS(SELECT 1 FROM clinic_schema.employee_location_memberships rm WHERE rm.employee_id=dd.user_id AND rm.clinic_location_id=a.clinic_location_id AND rm.active AND rm.revoked_at IS NULL AND rm.role='CLINIC_VETERINARIAN') THEN responsible.display_name END ELSE CASE WHEN EXISTS(SELECT 1 FROM clinic_schema.employee_location_memberships tm WHERE tm.employee_id=ass.user_id AND tm.clinic_location_id=a.clinic_location_id AND tm.active AND tm.revoked_at IS NULL AND tm.role='CLINIC_VETERINARIAN') THEN treating.display_name END END AS "responsibleDoctor",s.starts_at AS "scheduledStart",v.status AS "visitState",
        CASE WHEN v.ended_at IS NOT NULL THEN GREATEST(0,extract(epoch FROM clock_timestamp()-v.ended_at)::int) END AS "ageSeconds",
        EXISTS(SELECT 1 FROM clinical_schema.documentation_escalations e WHERE e.visit_id=v.id) escalated
        FROM booking_schema.appointments a JOIN clinic_schema.appointment_slots s ON s.id=a.slot_id JOIN pet_schema.pets p ON p.id=a.pet_id AND p.owner_id=a.owner_id
        LEFT JOIN clinical_schema.appointment_assignments ass ON ass.appointment_id=a.id AND ass.active
        LEFT JOIN clinical_schema.visits v ON v.appointment_id=a.id
        LEFT JOIN clinical_schema.visit_results r ON r.visit_id=v.id
        LEFT JOIN clinical_schema.doctor_identity_links li ON li.id=ass.link_id AND li.active LEFT JOIN clinic_schema.clinic_staff treating ON treating.id=li.staff_id AND treating.active
        LEFT JOIN clinical_schema.document_delegations dd ON dd.visit_id=v.id
        LEFT JOIN clinical_schema.doctor_identity_links dl ON dl.user_id=dd.user_id AND dl.location_id=a.clinic_location_id AND dl.active LEFT JOIN clinic_schema.clinic_staff responsible ON responsible.id=dl.staff_id AND responsible.active
        WHERE a.clinic_location_id=$1 AND ((a.status='CONFIRMED' AND v.id IS NULL AND ass.appointment_id IS NULL) OR (v.status IN ('COMPLETED','INCOMPLETE') AND COALESCE(r.status,'NOT_CREATED')<>'PUBLISHED'))
        ORDER BY s.starts_at,a.id LIMIT 100`,[locationId])).rows;
    }
    if(!actor.roles.includes(Role.CLINIC_VETERINARIAN))throw hidden();await this.access.assertExactClinicLocationMembership(client,actor,clinicId,locationId);
    return(await client.query(`SELECT t.id AS "transferId",t.appointment_id AS "appointmentId",t.kind,t.assignment_generation AS "assignmentGeneration",a.pet_id AS "petId",p.name AS "patientName"
      FROM clinical_schema.clinical_transfers t JOIN clinical_schema.doctor_identity_links li ON li.id=t.target_link_id JOIN booking_schema.appointments a ON a.id=t.appointment_id JOIN pet_schema.pets p ON p.id=a.pet_id AND p.owner_id=a.owner_id
      JOIN clinic_schema.employee_location_memberships m ON m.employee_id=li.user_id AND m.clinic_location_id=li.location_id
      WHERE li.user_id=$1 AND li.location_id=$2 AND li.active AND m.active AND m.revoked_at IS NULL AND m.role='CLINIC_VETERINARIAN' AND t.accepted_at IS NULL AND t.cancelled_at IS NULL ORDER BY t.created_at LIMIT 50`,[actor.sub,locationId])).rows;
  });}
  private reason(value:string){if(typeof value!=='string'||value.trim().length<3||value.length>500)throw new BadRequestException({code:'CLINICAL_REASON_REQUIRED'});}
  private visitView(v:Visit):Record<string,unknown>{return{visitId:v.id,appointmentId:v.appointment_id,status:v.status,version:v.version,startedAt:v.started_at?.toISOString()??null,endedAt:v.ended_at?.toISOString()??null};}
}
