// Additive explicit guest subject; no Owner/user/pet fabrication or applied migration edits.
exports.shorthands = undefined;
exports.up = (pgm) => pgm.sql(`
  CREATE TABLE booking_schema.guest_booking_contexts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id uuid NOT NULL REFERENCES clinic_schema.clinics(id),
    clinic_location_id uuid NOT NULL REFERENCES clinic_schema.clinic_locations(id),
    service_id uuid NOT NULL REFERENCES clinic_schema.clinic_services(id),
    receipt_hash char(64) NOT NULL UNIQUE,
    source_hash char(64) NOT NULL,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    contact_name text CHECK(contact_name IS NULL OR length(contact_name) BETWEEN 1 AND 80),
    contact_phone text CHECK(contact_phone IS NULL OR contact_phone ~ '^\\+[1-9][0-9]{7,14}$'),
    pet_name text CHECK(pet_name IS NULL OR length(pet_name) BETWEEN 1 AND 80),
    pet_species text CHECK(pet_species IN ('DOG','CAT','OTHER')),
    phone_verified boolean NOT NULL DEFAULT false CHECK(phone_verified=false),
    terms_version text,
    terms_acknowledged_at timestamptz,
    privacy_acknowledged_at timestamptz,
    submitted_at timestamptz,
    redacted_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    CHECK(expires_at>created_at),
    CHECK(submitted_at IS NULL OR redacted_at IS NOT NULL OR
      (contact_name IS NOT NULL AND contact_phone IS NOT NULL AND pet_name IS NOT NULL AND pet_species IS NOT NULL
       AND terms_version IS NOT NULL AND terms_acknowledged_at IS NOT NULL AND privacy_acknowledged_at IS NOT NULL))
  );
  CREATE INDEX guest_booking_context_expiry_idx ON booking_schema.guest_booking_contexts(expires_at);
  CREATE INDEX guest_booking_source_created_idx ON booking_schema.guest_booking_contexts(source_hash,created_at);
  ALTER TABLE booking_schema.booking_holds
    ADD COLUMN subject_kind text NOT NULL DEFAULT 'OWNER',
    ADD COLUMN guest_context_id uuid REFERENCES booking_schema.guest_booking_contexts(id),
    ALTER COLUMN owner_id DROP NOT NULL,
    ALTER COLUMN pet_id DROP NOT NULL,
    ADD CONSTRAINT booking_hold_subject_xor CHECK(
      (subject_kind='OWNER' AND owner_id IS NOT NULL AND pet_id IS NOT NULL AND guest_context_id IS NULL) OR
      (subject_kind='GUEST' AND owner_id IS NULL AND pet_id IS NULL AND guest_context_id IS NOT NULL)),
    ADD CONSTRAINT booking_hold_guest_once UNIQUE(guest_context_id),
    ADD CONSTRAINT booking_hold_guest_context_key UNIQUE(id,guest_context_id);
  ALTER TABLE booking_schema.appointments
    ADD COLUMN subject_kind text NOT NULL DEFAULT 'OWNER',
    ADD COLUMN guest_context_id uuid REFERENCES booking_schema.guest_booking_contexts(id),
    ALTER COLUMN owner_id DROP NOT NULL,
    ALTER COLUMN pet_id DROP NOT NULL,
    ADD CONSTRAINT appointment_subject_xor CHECK(
      (subject_kind='OWNER' AND owner_id IS NOT NULL AND pet_id IS NOT NULL AND guest_context_id IS NULL) OR
      (subject_kind='GUEST' AND owner_id IS NULL AND pet_id IS NULL AND guest_context_id IS NOT NULL)),
    ADD CONSTRAINT appointment_guest_hold_fk FOREIGN KEY(hold_id,guest_context_id)
      REFERENCES booking_schema.booking_holds(id,guest_context_id);
`);
exports.down = (pgm) => pgm.sql(`
  DO $$ BEGIN IF EXISTS(SELECT 1 FROM booking_schema.guest_booking_contexts) THEN
    RAISE EXCEPTION 'Guest evidence retained; roll back application consumers instead of deleting guest records';
  END IF; END $$;
  ALTER TABLE booking_schema.appointments DROP CONSTRAINT appointment_guest_hold_fk,
    DROP CONSTRAINT appointment_subject_xor, DROP COLUMN guest_context_id, DROP COLUMN subject_kind,
    ALTER COLUMN owner_id SET NOT NULL, ALTER COLUMN pet_id SET NOT NULL;
  ALTER TABLE booking_schema.booking_holds DROP CONSTRAINT booking_hold_subject_xor,
    DROP CONSTRAINT booking_hold_guest_once, DROP CONSTRAINT booking_hold_guest_context_key,
    DROP COLUMN guest_context_id, DROP COLUMN subject_kind,
    ALTER COLUMN owner_id SET NOT NULL, ALTER COLUMN pet_id SET NOT NULL;
  DROP TABLE booking_schema.guest_booking_contexts;
`);
