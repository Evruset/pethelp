import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service';
import { config } from '../config';
import { Capability } from '../auth/capability';
import { CapabilityEvaluatorService } from '../auth/capability-evaluator.service';
import { JwtPayload } from '../auth/auth.types';
import { documentRoot } from './document-restriction';
export type DocumentRestrictionInput = { clinicId: string; locationId: string; documentId: string; actor: JwtPayload };
const absent = () => new NotFoundException({code:'DOCUMENT_RESTRICTION_UNAVAILABLE'});
@Injectable()
export class DocumentRestrictionService {
  constructor(private readonly db: DatabaseService, private readonly capabilities: CapabilityEvaluatorService) {}
  private async gate(c: PoolClient) {
    const url=new URL(config.databaseUrl);
    if(process.env.NODE_ENV!=='test'||process.env.MVP_SCOPE_PROFILE!=='PILOT_V1'||process.env.DOCUMENT_CONTAINMENT_01A!=='true'
      ||url.hostname!=='127.0.0.1'||url.username!=='clinical_synthetic'||url.port!==process.env.DOCUMENT_CONTAINMENT_TEST_PORT
      ||!/^\/clinical_workflow_01_[a-f0-9]{32}$/.test(url.pathname)||url.pathname.slice(1)!==process.env.DOCUMENT_CONTAINMENT_TEST_DATABASE)throw absent();
    const admitted=await c.query(`SELECT 1 FROM medical_schema.document_restriction_environment e
      JOIN pg_database d ON d.datname=current_database()
      WHERE e.singleton AND e.synthetic_marker='DOCUMENT_CONTAINMENT_01A_SYNTHETIC' AND e.admission_ready
        AND e.database_name=current_database() AND current_database()=$1 AND current_user='clinical_synthetic'
        AND pg_get_userbyid(d.datdba)='clinical_synthetic'`,[process.env.DOCUMENT_CONTAINMENT_TEST_DATABASE]);
    if(!admitted.rows[0])throw absent();
  }
  private async authority(c: PoolClient, i: DocumentRestrictionInput, capability: Capability) {
    await this.capabilities.assertAllowed(c,{actor:i.actor,capability,resource:{aggregateType:'document.incident',clinicId:i.clinicId,locationId:i.locationId,documentId:i.documentId}});
    const grant=(await c.query<{id:string;owner_id:string;pet_id:string}>(`SELECT id,owner_id,pet_id FROM medical_schema.document_restriction_capability_grants
      WHERE employee_id=$1 AND document_id=$2 AND clinic_id=$3 AND location_id=$4 AND capability=$5`,[i.actor.sub,i.documentId,i.clinicId,i.locationId,capability])).rows[0];
    if(!grant)throw absent();return grant;
  }
  async metadata(i: DocumentRestrictionInput) {return this.db.withTransaction(async c=>{
    await this.gate(c);const g=await this.authority(c,i,Capability.DOCUMENT_RESTRICTION_METADATA);
    const root=await documentRoot(c,i.documentId,g.owner_id,g.pet_id);
    return{documentId:root.id,restricted:root.restricted,generation:root.generation,version:root.version};
  });}
  async restrict(i: DocumentRestrictionInput, expectedGeneration: number, expectedVersion: number, key: string, correlation: string) {return this.db.withTransaction(async c=>{
    await c.query("SET LOCAL lock_timeout='3000ms'; SET LOCAL statement_timeout='10000ms'");
    await this.gate(c);const grant=await this.authority(c,i,Capability.DOCUMENT_RESTRICT);
    // Membership/grant first, then stable document root, then evidence/idempotency. No share lock.
    const root=await documentRoot(c,i.documentId,grant.owner_id,grant.pet_id,true);
    const scope=`medical.document.restriction:${i.actor.sub}:${i.documentId}`;
    const fingerprint=createHash('sha256').update(JSON.stringify({clinicId:i.clinicId,locationId:i.locationId,documentId:i.documentId,expectedGeneration,expectedVersion,reasonCode:'SUSPECTED_DOCUMENT_DISCLOSURE'})).digest('hex');
    const prior=(await c.query<{request_fingerprint:string;response_body:unknown}>(`SELECT request_fingerprint,response_body FROM booking_schema.idempotency_records WHERE scope=$1 AND idempotency_key=$2 FOR UPDATE`,[scope,key])).rows[0];
    if(prior){if(prior.request_fingerprint!==fingerprint)throw new ConflictException({code:'IDEMPOTENCY_CONFLICT'});return prior.response_body;}
    if(root.generation!==expectedGeneration||root.version!==expectedVersion)throw new ConflictException({code:'DOCUMENT_RESTRICTION_VERSION_CONFLICT'});
    const generation=root.generation+1,version=root.version+1;
    await c.query(`UPDATE pet_schema.pet_documents SET safety_restricted=true,restriction_generation=$2,restriction_version=$3,restricted_at=COALESCE(restricted_at,clock_timestamp()) WHERE id=$1`,[root.id,generation,version]);
    const operation=(await c.query<{operation_id:string}>(`INSERT INTO medical_schema.document_restrictions(document_id,actor_id,grant_id,clinic_id,location_id,reason_code,fingerprint,idempotency_key,correlation_id,old_generation,generation,version)
      VALUES($1,$2,$3,$4,$5,'SUSPECTED_DOCUMENT_DISCLOSURE',$6,$7,$8,$9,$10,$11) RETURNING operation_id`,[root.id,i.actor.sub,grant.id,i.clinicId,i.locationId,fingerprint,key,correlation,root.generation,generation,version])).rows[0];
    const response={documentId:root.id,operationId:operation.operation_id,outcome:'RESTRICTION_APPLIED',restricted:true,generation,version};
    const event='medical.document.restriction.applied',payload=JSON.stringify({operationId:operation.operation_id,documentId:root.id,grantId:grant.id,previousGeneration:root.generation,generation,capability:Capability.DOCUMENT_RESTRICT,fingerprint});
    await c.query(`INSERT INTO audit_schema.audit_log(actor_type,actor_id,action,aggregate_type,aggregate_id,correlation_id,payload_json) VALUES('CLINIC_EMPLOYEE',$1,$2,'document_restriction',$3,$4,$5)`,[i.actor.sub,event,operation.operation_id,correlation,payload]);
    await c.query(`INSERT INTO booking_schema.outbox_events(event_type,correlation_id,aggregate_type,aggregate_id,aggregate_version,payload_json,deduplication_key) VALUES($1,$2,'document_restriction',$3,$4,$5,$6)`,[event,correlation,operation.operation_id,version,payload,`${scope}:${key}`]);
    await c.query(`INSERT INTO booking_schema.idempotency_records(scope,idempotency_key,status,request_fingerprint,response_status,response_body) VALUES($1,$2,'COMPLETED',$3,200,$4)`,[scope,key,fingerprint,JSON.stringify(response)]);
    return response;
  });}
}
