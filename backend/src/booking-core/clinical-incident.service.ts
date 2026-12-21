import {Injectable,NotFoundException,ConflictException} from '@nestjs/common';
import {createHash} from 'node:crypto';
import {DatabaseService} from '../database/database.service';
import {CapabilityEvaluatorService} from '../auth/capability-evaluator.service';
import {Capability} from '../auth/capability';
import {JwtPayload} from '../auth/auth.types';
import {clinicalWorkflowConfigured} from './clinical-workflow.service';
import {clinicalRoot} from './clinical-restriction';
import type{PoolClient}from'pg';
export type IncidentInput={clinicId:string;locationId:string;visitId:string;actor:JwtPayload};
const absent=()=>new NotFoundException({code:'CLINICAL_INCIDENT_UNAVAILABLE'});
@Injectable()
export class ClinicalIncidentService{
 constructor(private readonly db:DatabaseService,private readonly capabilities:CapabilityEvaluatorService){}
 private async gate(c:PoolClient){if(process.env.CLINICAL_SAFETY_01A!=='true'||!clinicalWorkflowConfigured())throw absent();const r=await c.query(`SELECT 1 FROM clinical_schema.incident_environment e JOIN clinical_schema.workflow_environment w ON w.singleton=e.singleton WHERE e.synthetic_marker='CLINICAL_SAFETY_01A_SYNTHETIC' AND w.synthetic_marker='CLINICAL_WORKFLOW_01_SYNTHETIC' AND w.admission_ready`);if(!r.rows[0])throw absent();}
 private async authority(c:PoolClient,i:IncidentInput,cap:Capability){await this.capabilities.assertAllowed(c,{actor:i.actor,capability:cap,resource:{aggregateType:'clinical.incident',clinicId:i.clinicId,locationId:i.locationId,visitId:i.visitId}});}
 async metadata(i:IncidentInput){return this.db.withTransaction(async c=>{await this.gate(c);await this.authority(c,i,Capability.CLINICAL_INCIDENT_METADATA);const root=await clinicalRoot(c,i.visitId);const can=async(cap:Capability)=>{try{await this.authority(c,i,cap);return true;}catch{return false;}};const incidents=(await c.query(`SELECT i.id,i.state,i.version,i.reason_code AS "reasonCode",i.reported_at AS "reportedAt",(r.id IS NOT NULL) AS "restrictionApplied" FROM clinical_schema.clinical_incidents i LEFT JOIN clinical_schema.incident_restrictions r ON r.incident_id=i.id WHERE i.source_visit_id=$1 ORDER BY i.reported_at,i.id`,[i.visitId])).rows;return{visitId:i.visitId,restricted:root.restricted,restrictionGeneration:root.restriction_generation,canReport:await can(Capability.CLINICAL_INCIDENT_REPORT),canRestrict:await can(Capability.CLINICAL_INCIDENT_RESTRICT),incidents};});}
 async command(i:IncidentInput,b:{action:'REPORT'|'REPORT_AND_RESTRICT'|'RESTRICT';expectedGeneration:number;reasonCode:'SUSPECTED_PATIENT_MISMATCH';incidentId?:string},version:number,key:string,correlation:string){return this.db.withTransaction(async c=>{
 await c.query("SET LOCAL lock_timeout='1500ms'; SET LOCAL statement_timeout='8000ms'");await this.gate(c);
 // Same authoritative hold/appointment order as clinical workflow; no incident-first lock chain.
 const context=(await c.query(`SELECT v.id FROM clinical_schema.visits v JOIN booking_schema.appointments a ON a.id=v.appointment_id JOIN booking_schema.booking_holds h ON h.id=a.hold_id WHERE v.id=$1 AND v.clinic_id=$2 AND v.location_id=$3 FOR UPDATE OF h,a`,[i.visitId,i.clinicId,i.locationId])).rows[0];if(!context)throw absent();
 await this.authority(c,i,b.action==='REPORT'?Capability.CLINICAL_INCIDENT_REPORT:Capability.CLINICAL_INCIDENT_RESTRICT);
 const root=await clinicalRoot(c,i.visitId,true),scope=`clinical.incident:${i.actor.sub}:${i.visitId}`,fingerprint=createHash('sha256').update(JSON.stringify({version,action:b.action,expectedGeneration:b.expectedGeneration,reasonCode:b.reasonCode,incidentId:b.incidentId??null})).digest('hex');
 const prior=(await c.query(`SELECT request_fingerprint,response_body FROM booking_schema.idempotency_records WHERE scope=$1 AND idempotency_key=$2 FOR UPDATE`,[scope,key])).rows[0];if(prior){if(prior.request_fingerprint!==fingerprint)throw new ConflictException({code:'IDEMPOTENCY_CONFLICT'});return prior.response_body;}
 if(root.restriction_generation!==b.expectedGeneration)throw new ConflictException({code:'CLINICAL_RESTRICTION_VERSION_CONFLICT'});
 let incident;if(b.action==='RESTRICT'){incident=(await c.query(`SELECT * FROM clinical_schema.clinical_incidents WHERE id=$1 AND source_visit_id=$2 FOR UPDATE`,[b.incidentId,i.visitId])).rows[0];if(!incident)throw absent();if(incident.version!==version||(await c.query('SELECT id FROM clinical_schema.incident_restrictions WHERE incident_id=$1',[incident.id])).rows[0])throw new ConflictException({code:'CLINICAL_INCIDENT_VERSION_CONFLICT'});await c.query('UPDATE clinical_schema.clinical_incidents SET version=version+1 WHERE id=$1',[incident.id]);incident.version++;}
 else{if(version!==0)throw new ConflictException({code:'CLINICAL_INCIDENT_VERSION_CONFLICT'});incident=(await c.query(`INSERT INTO clinical_schema.clinical_incidents(source_visit_id,clinic_id,location_id,reported_by,reason_code) VALUES($1,$2,$3,$4,$5) RETURNING *`,[i.visitId,i.clinicId,i.locationId,i.actor.sub,b.reasonCode])).rows[0];}
 let generation=root.restriction_generation;const restricted=b.action!=='REPORT';if(restricted){generation++;await c.query('UPDATE clinical_schema.visits SET safety_restricted=true,restriction_generation=$2 WHERE id=$1',[i.visitId,generation]);await c.query(`INSERT INTO clinical_schema.incident_restrictions(incident_id,source_visit_id,generation,applied_by,reason_code) VALUES($1,$2,$3,$4,$5)`,[incident.id,i.visitId,generation,i.actor.sub,b.reasonCode]);}
 const result={incidentId:incident.id,visitId:i.visitId,state:'OPEN',version:incident.version,outcome:restricted?'RESTRICTION_APPLIED':'REPORT_RECORDED',restricted:root.restricted||restricted,restrictionGeneration:generation};
 const event=restricted?'clinical.incident.restriction.applied':'clinical.incident.reported',payload={incidentId:incident.id,sourceVisitId:i.visitId,reasonCode:b.reasonCode,previousGeneration:root.restriction_generation,generation,capability:restricted?Capability.CLINICAL_INCIDENT_RESTRICT:Capability.CLINICAL_INCIDENT_REPORT,fingerprint};
 await c.query(`INSERT INTO audit_schema.audit_log(actor_type,actor_id,action,aggregate_type,aggregate_id,correlation_id,payload_json) VALUES('CLINIC_EMPLOYEE',$1,$2,'clinical_incident',$3,$4,$5)`,[i.actor.sub,event,incident.id,correlation,JSON.stringify(payload)]);
 await c.query(`INSERT INTO booking_schema.outbox_events(event_type,correlation_id,aggregate_type,aggregate_id,aggregate_version,payload_json,deduplication_key) VALUES($1,$2,'clinical_incident',$3,$4,$5,$6)`,[event,correlation,incident.id,incident.version,JSON.stringify(payload),`${scope}:${key}`]);
 await c.query(`INSERT INTO booking_schema.idempotency_records(scope,idempotency_key,status,request_fingerprint,response_status,response_body) VALUES($1,$2,'COMPLETED',$3,200,$4)`,[scope,key,fingerprint,JSON.stringify(result)]);return result;
 });}
}
