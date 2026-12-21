import type { DatabaseService } from '../database/database.service';

const policyPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function publicDoctorPolicyVersion(value = process.env.PUBLIC_DOCTOR_CONSENT_POLICY_VERSION) {
  return value && policyPattern.test(value) ? value : undefined;
}

function id(value: unknown): string {
  if (typeof value !== 'string' || !uuidPattern.test(value)) throw Error('INVALID_CONSENT_ID');
  return value.toLowerCase();
}

function timestamp(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value) {
    throw Error('INVALID_CONSENT_TIMESTAMP');
  }
  return value;
}

// Operational intake only. The evidence reference is issued after verification
// of the clinician's decision in the approved consent workflow.
export async function recordDoctorPublicationConsent(database: Pick<DatabaseService, 'query'>, input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('INVALID_CONSENT_COMMAND');
  const command = input as Record<string, unknown>;
  const evidenceRef = id(command.evidenceRef);

  if (command.kind === 'grant') {
    const policyVersion = publicDoctorPolicyVersion();
    if (!policyVersion || command.policyVersion !== policyVersion) throw Error('CONSENT_POLICY_MISMATCH');
    const consentedAt = timestamp(command.consentedAt);
    const result = await database.query<{ id: string }>(`
      INSERT INTO clinic_schema.doctor_publication_consents
        (identity_link_id, subject_user_id, staff_id, clinic_id, location_id, policy_version, grant_evidence_ref, consented_at)
      SELECT link.id, link.user_id, link.staff_id, clinic.id, location.id, $4, $5::uuid, $6::timestamptz
      FROM clinical_schema.doctor_identity_links link
      JOIN clinic_schema.clinic_staff staff
        ON staff.id = link.staff_id AND staff.clinic_location_id = link.location_id
       AND staff.active AND staff.role = 'VETERINARIAN'
      JOIN clinic_schema.clinic_locations location
        ON location.id = link.location_id AND location.status = 'ACTIVE'
      JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id AND clinic.status = 'ACTIVE'
      JOIN clinic_schema.employee_location_memberships membership
        ON membership.employee_id = link.user_id AND membership.clinic_location_id = link.location_id
       AND membership.active AND membership.revoked_at IS NULL AND membership.role = 'CLINIC_VETERINARIAN'
      WHERE link.id = $1::uuid AND clinic.id = $2::uuid AND location.id = $3::uuid
        AND link.active AND link.verification_source = 'VERIFIED_STAFFING'
        AND $6::timestamptz <= clock_timestamp()
      FOR SHARE OF link, staff, clinic, location, membership
      ON CONFLICT DO NOTHING
      RETURNING id
    `, [id(command.identityLinkId), id(command.clinicId), id(command.locationId), policyVersion, evidenceRef, consentedAt]);
    if (!result.rows[0]) throw Error('CONSENT_GRANT_NOT_RECORDED');
    return { consentId: result.rows[0].id, status: 'GRANTED' as const };
  }

  if (command.kind === 'revoke' && (command.reason === 'WITHDRAWN' || command.reason === 'CORRECTION')) {
    const result = await database.query<{ id: string }>(`
      UPDATE clinic_schema.doctor_publication_consents
      SET revoked_at = clock_timestamp(), revoked_by = session_user,
          revocation_evidence_ref = $2::uuid, revocation_reason = $3
      WHERE id = $1::uuid AND revoked_at IS NULL
      RETURNING id
    `, [id(command.consentId), evidenceRef, command.reason]);
    if (!result.rows[0]) throw Error('CONSENT_REVOCATION_NOT_RECORDED');
    return { consentId: result.rows[0].id, status: 'REVOKED' as const };
  }
  throw Error('INVALID_CONSENT_COMMAND');
}
