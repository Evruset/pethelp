exports.up = (pgm) => pgm.sql(`
  CREATE TABLE clinic_schema.doctor_publication_consents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    identity_link_id uuid NOT NULL,
    subject_user_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    clinic_id uuid NOT NULL REFERENCES clinic_schema.clinics(id),
    location_id uuid NOT NULL REFERENCES clinic_schema.clinic_locations(id),
    policy_version text NOT NULL CHECK (policy_version ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$'),
    field_set text NOT NULL DEFAULT 'V50_PUBLIC_DOCTOR_SUMMARY_V1'
      CHECK (field_set = 'V50_PUBLIC_DOCTOR_SUMMARY_V1'),
    grant_evidence_ref uuid NOT NULL UNIQUE,
    consented_at timestamptz NOT NULL,
    recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    recorded_by name NOT NULL DEFAULT session_user,
    revoked_at timestamptz,
    revoked_by name,
    revocation_evidence_ref uuid UNIQUE,
    revocation_reason text CHECK (revocation_reason IN ('WITHDRAWN', 'CORRECTION')),
    CHECK (consented_at <= recorded_at),
    CHECK (
      (revoked_at IS NULL AND revoked_by IS NULL AND revocation_evidence_ref IS NULL AND revocation_reason IS NULL)
      OR
      (revoked_at IS NOT NULL AND revoked_at >= recorded_at AND revoked_by IS NOT NULL
       AND revocation_evidence_ref IS NOT NULL AND revocation_reason IS NOT NULL)
    ),
    FOREIGN KEY (identity_link_id, subject_user_id, location_id)
      REFERENCES clinical_schema.doctor_identity_links(id, user_id, location_id),
    FOREIGN KEY (staff_id, location_id) REFERENCES clinic_schema.clinic_staff(id, clinic_location_id),
    -- Closed intervals reject pre-revocation evidence, even during a concurrent grant.
    EXCLUDE USING gist (
      staff_id WITH =, location_id WITH =, clinic_id WITH =,
      tstzrange(consented_at, revoked_at, '[]') WITH &&
    )
  );
  CREATE INDEX doctor_publication_active_grant
    ON clinic_schema.doctor_publication_consents(staff_id, location_id, clinic_id)
    WHERE revoked_at IS NULL;

  CREATE FUNCTION clinic_schema.guard_doctor_publication_consent() RETURNS trigger
  LANGUAGE plpgsql AS $$
  BEGIN
    IF TG_OP <> 'UPDATE' THEN
      RAISE EXCEPTION 'Doctor publication consent history is retained' USING ERRCODE = '23514';
    END IF;
    IF OLD.revoked_at IS NOT NULL OR NEW.revoked_at IS NULL
       OR to_jsonb(OLD) - ARRAY['revoked_at', 'revoked_by', 'revocation_evidence_ref', 'revocation_reason']
          IS DISTINCT FROM
          to_jsonb(NEW) - ARRAY['revoked_at', 'revoked_by', 'revocation_evidence_ref', 'revocation_reason'] THEN
      RAISE EXCEPTION 'Doctor publication consent may only be revoked once' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END;
  $$;
  CREATE TRIGGER doctor_publication_consent_immutable
    BEFORE UPDATE OR DELETE ON clinic_schema.doctor_publication_consents
    FOR EACH ROW EXECUTE FUNCTION clinic_schema.guard_doctor_publication_consent();
  CREATE TRIGGER doctor_publication_consent_no_truncate
    BEFORE TRUNCATE ON clinic_schema.doctor_publication_consents
    FOR EACH STATEMENT EXECUTE FUNCTION clinic_schema.guard_doctor_publication_consent();

  CREATE VIEW clinic_schema.active_doctor_publication_consents AS
    SELECT consent.staff_id, consent.clinic_id, consent.location_id, consent.policy_version
    FROM clinic_schema.doctor_publication_consents consent
    JOIN clinical_schema.doctor_identity_links link
      ON link.id = consent.identity_link_id AND link.user_id = consent.subject_user_id
     AND link.staff_id = consent.staff_id AND link.location_id = consent.location_id
     AND link.active AND link.verification_source = 'VERIFIED_STAFFING'
    JOIN clinic_schema.clinic_staff staff
      ON staff.id = link.staff_id AND staff.clinic_location_id = link.location_id
     AND staff.active AND staff.role = 'VETERINARIAN'
    JOIN clinic_schema.clinic_locations location
      ON location.id = consent.location_id AND location.clinic_id = consent.clinic_id AND location.status = 'ACTIVE'
    JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id AND clinic.status = 'ACTIVE'
    WHERE consent.revoked_at IS NULL AND consent.field_set = 'V50_PUBLIC_DOCTOR_SUMMARY_V1'
      AND EXISTS (
        SELECT 1 FROM clinic_schema.employee_location_memberships membership
        WHERE membership.employee_id = link.user_id AND membership.clinic_location_id = link.location_id
          AND membership.role = 'CLINIC_VETERINARIAN' AND membership.active AND membership.revoked_at IS NULL
      );
`);

exports.down = () => { throw Error('Forward-only doctor publication consent history'); };
