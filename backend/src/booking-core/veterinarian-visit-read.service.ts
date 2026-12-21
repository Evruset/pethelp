import { clinicalWorkflowConfigured } from './clinical-workflow.service';
import { Injectable } from '@nestjs/common';
import { JwtPayload } from '../auth/auth.types';
import { DomainErrors } from '../common/domain-error';
import { DatabaseService } from '../database/database.service';
import { ClinicEmployeeAccessService } from './clinic-employee-access.service';

export type VeterinarianVisitView = { holdId: string; clinicId: string; locationId: string; scheduledStart: string; scheduledEnd: string; status: string; petDisplayName: string; species: string };
export type VeterinarianVisitDetailView = VeterinarianVisitView & { visitId: string | null; appointmentId: string; clinicalWorkflow?:{petId:string;assignmentGeneration:number;visitVersion:number|null} };
@Injectable()
export class VeterinarianVisitReadService {
  constructor(private readonly database: DatabaseService, private readonly access: ClinicEmployeeAccessService) {}
  async list(clinicId: string, locationId: string, employee: JwtPayload): Promise<VeterinarianVisitView[]> {
    return this.database.withTransaction(async (client) => {
      await this.access.assertClinicalVisitWorkspaceReadAccess(client, employee, clinicId, locationId);
      const result = await client.query<VeterinarianVisitRow>(`
        SELECT h.id::text AS hold_id, l.clinic_id::text AS clinic_id,
               s.clinic_location_id::text AS location_id, s.starts_at, s.ends_at,
               COALESCE(v.status,CASE WHEN a.status='NO_SHOW' THEN 'NO_SHOW' ELSE 'CONFIRMED' END) AS state,
               p.name AS pet_name, p.species
        FROM booking_schema.booking_holds h
        JOIN booking_schema.appointments a ON a.hold_id = h.id AND a.owner_id = h.owner_id AND a.pet_id = h.pet_id AND a.slot_id = h.slot_id
        JOIN clinic_schema.appointment_slots s ON s.id = h.slot_id
        JOIN clinic_schema.clinic_locations l ON l.id = s.clinic_location_id
        JOIN pet_schema.pets p ON p.id = h.pet_id
        LEFT JOIN clinical_schema.appointment_assignments ass ON ass.appointment_id=a.id
        LEFT JOIN clinical_schema.visits v ON v.appointment_id = a.id AND v.booking_hold_id = h.id
          AND v.owner_id = a.owner_id AND v.pet_id = a.pet_id
          AND v.clinic_id = l.clinic_id AND v.location_id = s.clinic_location_id AND v.slot_id = h.slot_id
        WHERE l.clinic_id = $1::uuid
          AND s.clinic_location_id = $2::uuid
          AND ((h.state='CONFIRMED' AND a.status IN ('CONFIRMED','INCOMPLETE','NO_SHOW')) OR (h.state='COMPLETED' AND a.status='COMPLETED' AND v.status='COMPLETED'))
          AND ($3::uuid IS NOT NULL)
          AND ((ass.appointment_id IS NULL AND NOT $4::boolean AND COALESCE(v.policy_revision,'LEGACY_COMPLETION')='LEGACY_COMPLETION')
            OR (ass.active AND EXISTS(SELECT 1 FROM clinical_schema.doctor_identity_links li JOIN clinic_schema.employee_location_memberships m ON m.employee_id=li.user_id AND m.clinic_location_id=li.location_id
              JOIN clinic_schema.clinic_staff st ON st.id=li.staff_id AND st.clinic_location_id=li.location_id
              WHERE li.user_id=COALESCE((SELECT dd.user_id FROM clinical_schema.document_delegations dd WHERE dd.visit_id=v.id),ass.user_id) AND li.location_id=ass.location_id AND li.active AND st.active AND st.role='VETERINARIAN' AND m.active AND m.revoked_at IS NULL AND m.role='CLINIC_VETERINARIAN')
              AND (COALESCE((SELECT dd.user_id FROM clinical_schema.document_delegations dd WHERE dd.visit_id=v.id),ass.user_id)=$3::uuid)))
        ORDER BY s.starts_at
      `, [clinicId, locationId,employee.sub,clinicalWorkflowConfigured()]);
      return result.rows.map(toView);
    });
  }

  async detail(clinicId: string, locationId: string, holdId: string, employee: JwtPayload): Promise<VeterinarianVisitDetailView> {
    return this.database.withTransaction(async (client) => {
      await this.access.assertClinicalVisitWorkspaceReadAccess(client, employee, clinicId, locationId);
      const result = await client.query<VeterinarianVisitDetailRow>(`
        SELECT h.id::text AS hold_id, l.clinic_id::text AS clinic_id,
               s.clinic_location_id::text AS location_id, s.starts_at, s.ends_at,
               COALESCE(v.status,CASE WHEN a.status='NO_SHOW' THEN 'NO_SHOW' ELSE 'CONFIRMED' END) AS state,
               p.name AS pet_name, p.species, v.id::text AS visit_id, a.id::text AS appointment_id, a.pet_id, ass.generation AS assignment_generation, v.version AS visit_version
        FROM booking_schema.booking_holds h
        JOIN booking_schema.appointments a ON a.hold_id = h.id AND a.owner_id = h.owner_id AND a.pet_id = h.pet_id AND a.slot_id = h.slot_id
        JOIN clinic_schema.appointment_slots s ON s.id = h.slot_id
        JOIN clinic_schema.clinic_locations l ON l.id = s.clinic_location_id
        JOIN pet_schema.pets p ON p.id = h.pet_id
        LEFT JOIN clinical_schema.appointment_assignments ass ON ass.appointment_id=a.id
        LEFT JOIN clinical_schema.visits v ON v.appointment_id = a.id AND v.booking_hold_id = h.id
          AND v.owner_id = a.owner_id AND v.pet_id = a.pet_id
          AND v.clinic_id = l.clinic_id AND v.location_id = s.clinic_location_id AND v.slot_id = h.slot_id
        WHERE h.id = $1::uuid
          AND l.clinic_id = $2::uuid
          AND s.clinic_location_id = $3::uuid
          AND ((h.state='CONFIRMED' AND a.status IN ('CONFIRMED','INCOMPLETE','NO_SHOW')) OR (h.state='COMPLETED' AND a.status='COMPLETED' AND v.status='COMPLETED'))
          AND ($4::uuid IS NOT NULL)
          AND ((ass.appointment_id IS NULL AND NOT $5::boolean AND COALESCE(v.policy_revision,'LEGACY_COMPLETION')='LEGACY_COMPLETION')
            OR (ass.active AND EXISTS(SELECT 1 FROM clinical_schema.doctor_identity_links li JOIN clinic_schema.employee_location_memberships m ON m.employee_id=li.user_id AND m.clinic_location_id=li.location_id
              JOIN clinic_schema.clinic_staff st ON st.id=li.staff_id AND st.clinic_location_id=li.location_id
              WHERE li.user_id=COALESCE((SELECT dd.user_id FROM clinical_schema.document_delegations dd WHERE dd.visit_id=v.id),ass.user_id) AND li.location_id=ass.location_id AND li.active AND st.active AND st.role='VETERINARIAN' AND m.active AND m.revoked_at IS NULL AND m.role='CLINIC_VETERINARIAN')
              AND (COALESCE((SELECT dd.user_id FROM clinical_schema.document_delegations dd WHERE dd.visit_id=v.id),ass.user_id)=$4::uuid)))
      `, [holdId, clinicId, locationId,employee.sub,clinicalWorkflowConfigured()]);
      if (!result.rows[0]) throw DomainErrors.clinicScopeMismatch();
      return { ...toView(result.rows[0]), visitId: result.rows[0].visit_id, appointmentId: result.rows[0].appointment_id, ...(result.rows[0].assignment_generation ? {clinicalWorkflow:{petId:result.rows[0].pet_id,assignmentGeneration:result.rows[0].assignment_generation,visitVersion:result.rows[0].visit_version}} : {}) };
    });
  }
}

type VeterinarianVisitRow = {
  hold_id: string; clinic_id: string; location_id: string; starts_at: Date; ends_at: Date;
  state: 'CONFIRMED' | 'COMPLETED' | 'IN_PROGRESS' | 'INCOMPLETE' | 'NO_SHOW'; pet_name: string; species: string;
};
type VeterinarianVisitDetailRow = VeterinarianVisitRow & { visit_id: string | null; appointment_id: string; pet_id:string; assignment_generation:number|null; visit_version:number|null };

function toView(row: VeterinarianVisitRow): VeterinarianVisitView {
  return {
    holdId: row.hold_id,
    clinicId: row.clinic_id,
    locationId: row.location_id,
    scheduledStart: row.starts_at.toISOString(),
    scheduledEnd: row.ends_at.toISOString(),
    status: row.state,
    petDisplayName: row.pet_name,
    species: row.species,
  };
}
