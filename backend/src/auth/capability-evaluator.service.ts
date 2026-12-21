import { Injectable, Logger } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DomainErrors } from '../common/domain-error';
import { JwtPayload } from './auth.types';
import { Capability, CapabilityResource, hasCapability } from './capability';
import { TELEMED_INTAKE_CATEGORIES } from '../modules/telemed/dto/create-telemed-intake.dto';

const TELEMED_AUDIT_TRAIL_DATA_CATEGORIES = new Set([
  'GENERAL_QUESTION', 'SKIN_EAR_EYE', 'NUTRITION', 'BEHAVIOR', 'MEDICATION_QUESTION', 'POST_VISIT_FOLLOW_UP',
]);

/** Server-side deny-by-default evaluator. JWT scopes are early rejects only. */
@Injectable()
export class CapabilityEvaluatorService {
  private readonly logger = new Logger(CapabilityEvaluatorService.name);

  async assertAllowed(client: PoolClient, input: { actor: JwtPayload; capability: Capability; resource: CapabilityResource }): Promise<void> {
    const { actor, capability, resource } = input;
    if(resource.aggregateType==='document.incident'){
      if(![Capability.DOCUMENT_RESTRICT,Capability.DOCUMENT_RESTRICTION_METADATA].includes(capability)||!actor.clinicIds?.includes(resource.clinicId)||!actor.locationIds?.includes(resource.locationId))return this.deny('capability');
      const grant=await client.query(`SELECT g.id FROM medical_schema.document_restriction_capability_grants g
        JOIN pet_schema.pet_documents d ON d.id=g.document_id AND d.owner_id=g.owner_id AND d.pet_id=g.pet_id
        JOIN clinic_schema.employee_location_memberships m ON m.employee_id=g.employee_id AND m.clinic_location_id=g.location_id
        JOIN clinic_schema.clinic_locations l ON l.id=g.location_id AND l.clinic_id=g.clinic_id
        WHERE g.employee_id=$1 AND g.document_id=$2 AND g.clinic_id=$3 AND g.location_id=$4 AND g.capability=$5
          AND d.deleted_at IS NULL AND d.doc_type IN ('PASSPORT','HISTORY') AND g.active AND g.expires_at>clock_timestamp()
          AND g.verification_source='SYNTHETIC_FIXTURE' AND m.active AND m.revoked_at IS NULL
          AND m.role=g.granted_role AND m.role=ANY($6::text[]) FOR SHARE OF g,m`,[actor.sub,resource.documentId,resource.clinicId,resource.locationId,capability,actor.roles]);
      if(!grant.rows[0])return this.deny('capability');return;
    }
    if(resource.aggregateType==='clinical.incident'){
      if(![Capability.CLINICAL_INCIDENT_REPORT,Capability.CLINICAL_INCIDENT_RESTRICT,Capability.CLINICAL_INCIDENT_METADATA].includes(capability)||!actor.clinicIds?.includes(resource.clinicId)||!actor.locationIds?.includes(resource.locationId))return this.deny('capability');
      const grant=await client.query(`SELECT g.id FROM clinical_schema.incident_capability_grants g JOIN clinic_schema.employee_location_memberships m ON m.employee_id=g.employee_id AND m.clinic_location_id=g.location_id JOIN clinical_schema.visits v ON v.id=g.source_visit_id
        WHERE g.employee_id=$1 AND g.source_visit_id=$2 AND g.clinic_id=$3 AND g.location_id=$4 AND v.clinic_id=g.clinic_id AND v.location_id=g.location_id AND g.capability=$5 AND g.active AND g.expires_at>clock_timestamp() AND g.verification_source='SYNTHETIC_FIXTURE' AND m.active AND m.revoked_at IS NULL AND m.role=g.granted_role AND m.role=ANY($6::text[]) FOR SHARE OF g,m`,[actor.sub,resource.visitId,resource.clinicId,resource.locationId,capability,actor.roles]);
      if(!grant.rows[0])return this.deny('capability');return;
    }
    if (!hasCapability(actor, capability)) return this.deny('capability');
    if (resource.aggregateType === 'telemed.vet.audit-trail') {
      if (resource.assignedEmployeeId !== actor.sub) return this.deny('assignment');
      if (!TELEMED_INTAKE_CATEGORIES.includes(resource.dataCategory as typeof TELEMED_INTAKE_CATEGORIES[number]) || !TELEMED_AUDIT_TRAIL_DATA_CATEGORIES.has(resource.dataCategory)) return this.deny('data-category');
      return;
    }
    if (resource.aggregateType === 'telemed.vet.queue' || resource.aggregateType === 'ops.slo.snapshot') return;
    if (!actor.locationIds?.includes(resource.locationId)) return this.deny('location-scope');
    if (resource.clinicId && !actor.clinicIds?.includes(resource.clinicId)) return this.deny('clinic-scope');

    const membership = await client.query<{ employee_id: string }>(`
      SELECT employee_id FROM clinic_schema.employee_location_memberships
      WHERE employee_id = $1::uuid AND clinic_location_id = $2::uuid
        AND active = true AND revoked_at IS NULL
      FOR SHARE
    `, [actor.sub, resource.locationId]);
    if (!membership.rows[0]) return this.deny('inactive-membership');
  }

  private deny(reason: 'capability' | 'location-scope' | 'clinic-scope' | 'inactive-membership' | 'assignment' | 'data-category'): never {
    this.logger.warn(`capability_denied reason=${reason}`);
    throw DomainErrors.clinicScopeMismatch();
  }
}
