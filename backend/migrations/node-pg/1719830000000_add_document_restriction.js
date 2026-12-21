exports.up = pgm => pgm.sql(`
ALTER TABLE pet_schema.pet_documents
 ADD COLUMN safety_restricted boolean NOT NULL DEFAULT false,
 ADD COLUMN restriction_generation integer NOT NULL DEFAULT 0,
 ADD COLUMN restriction_version integer NOT NULL DEFAULT 0,
 ADD COLUMN restricted_at timestamptz,
 ADD CONSTRAINT document_restriction_state CHECK ((NOT safety_restricted AND restriction_generation=0 AND restriction_version=0 AND restricted_at IS NULL) OR (safety_restricted AND restriction_generation>0 AND restriction_version=restriction_generation AND restricted_at IS NOT NULL));
CREATE TABLE medical_schema.document_restriction_environment (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 synthetic_marker text NOT NULL CHECK(synthetic_marker='DOCUMENT_CONTAINMENT_01A_SYNTHETIC'),
 database_name text NOT NULL, admission_ready boolean NOT NULL DEFAULT false);
CREATE TABLE medical_schema.document_restriction_capability_grants (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL REFERENCES identity_schema.users(id),
 document_id uuid NOT NULL REFERENCES pet_schema.pet_documents(id), owner_id uuid NOT NULL, pet_id uuid NOT NULL,
 clinic_id uuid NOT NULL, location_id uuid NOT NULL, granted_role text NOT NULL,
 capability text NOT NULL CHECK(capability IN ('medical.document.restrict','medical.document.read-restriction-metadata')),
 active boolean NOT NULL DEFAULT true, expires_at timestamptz NOT NULL,
 verification_source text NOT NULL CHECK(verification_source='SYNTHETIC_FIXTURE'),
 UNIQUE(employee_id,document_id,clinic_id,location_id,capability));
CREATE TABLE medical_schema.document_restrictions (
 operation_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), document_id uuid NOT NULL REFERENCES pet_schema.pet_documents(id),
 actor_id uuid NOT NULL REFERENCES identity_schema.users(id), grant_id uuid NOT NULL REFERENCES medical_schema.document_restriction_capability_grants(id),
 clinic_id uuid NOT NULL, location_id uuid NOT NULL,
 reason_code text NOT NULL CHECK(reason_code='SUSPECTED_DOCUMENT_DISCLOSURE'),
 fingerprint char(64) NOT NULL CHECK(fingerprint ~ '^[a-f0-9]{64}$'), idempotency_key uuid NOT NULL, correlation_id uuid NOT NULL,
 old_generation integer NOT NULL CHECK(old_generation>=0), generation integer NOT NULL CHECK(generation=old_generation+1),
 version integer NOT NULL CHECK(version=generation), applied_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(document_id,generation), UNIQUE(actor_id,document_id,idempotency_key));
CREATE FUNCTION medical_schema.guard_document_restriction_state() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NEW.id<>OLD.id OR (OLD.safety_restricted AND NOT NEW.safety_restricted) OR NEW.restriction_generation<OLD.restriction_generation OR NEW.restriction_generation>OLD.restriction_generation+1 OR NEW.restriction_version<OLD.restriction_version OR (OLD.restricted_at IS NOT NULL AND NEW.restricted_at IS DISTINCT FROM OLD.restricted_at) THEN RAISE EXCEPTION 'document restriction is monotonic' USING ERRCODE='23514'; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER document_restriction_monotonic BEFORE UPDATE ON pet_schema.pet_documents FOR EACH ROW EXECUTE FUNCTION medical_schema.guard_document_restriction_state();
CREATE FUNCTION medical_schema.document_restriction_immutable() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'document restriction evidence is retained' USING ERRCODE='23514'; END $$;
CREATE TRIGGER document_restriction_immutable BEFORE UPDATE OR DELETE ON medical_schema.document_restrictions FOR EACH ROW EXECUTE FUNCTION medical_schema.document_restriction_immutable();
CREATE TRIGGER document_restriction_no_truncate BEFORE TRUNCATE ON medical_schema.document_restrictions FOR EACH STATEMENT EXECUTE FUNCTION medical_schema.document_restriction_immutable();
`);
exports.down = () => { throw Error('Forward-only document containment; preserve restrictions and evidence'); };
