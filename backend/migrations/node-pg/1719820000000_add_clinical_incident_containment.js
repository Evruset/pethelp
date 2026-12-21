exports.up=pgm=>pgm.sql(`
ALTER TABLE clinical_schema.visits ADD COLUMN restriction_generation integer NOT NULL DEFAULT 0 CHECK(restriction_generation>=0);
CREATE TABLE clinical_schema.incident_environment(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),synthetic_marker text NOT NULL CHECK(synthetic_marker='CLINICAL_SAFETY_01A_SYNTHETIC'));
CREATE TABLE clinical_schema.incident_capability_grants(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),employee_id uuid NOT NULL,source_visit_id uuid NOT NULL REFERENCES clinical_schema.visits(id),
 clinic_id uuid NOT NULL,location_id uuid NOT NULL,granted_role text NOT NULL,capability text NOT NULL CHECK(capability IN('clinical.incident.report','clinical.incident.restrict','clinical.incident.read-metadata')),
 active boolean NOT NULL DEFAULT true,expires_at timestamptz NOT NULL,verification_source text NOT NULL CHECK(verification_source='SYNTHETIC_FIXTURE'),
 UNIQUE(employee_id,source_visit_id,capability));
CREATE TABLE clinical_schema.clinical_incidents(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),source_visit_id uuid NOT NULL REFERENCES clinical_schema.visits(id),clinic_id uuid NOT NULL,location_id uuid NOT NULL,
 state text NOT NULL DEFAULT 'OPEN' CHECK(state='OPEN'),version integer NOT NULL DEFAULT 1 CHECK(version>0),reported_by uuid NOT NULL,reported_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 reason_code text NOT NULL CHECK(reason_code='SUSPECTED_PATIENT_MISMATCH'));
CREATE TABLE clinical_schema.incident_restrictions(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),incident_id uuid NOT NULL UNIQUE REFERENCES clinical_schema.clinical_incidents(id),source_visit_id uuid NOT NULL REFERENCES clinical_schema.visits(id),
 generation integer NOT NULL CHECK(generation>0),applied_by uuid NOT NULL,applied_at timestamptz NOT NULL DEFAULT clock_timestamp(),reason_code text NOT NULL CHECK(reason_code='SUSPECTED_PATIENT_MISMATCH'),UNIQUE(source_visit_id,generation));
CREATE FUNCTION clinical_schema.guard_incident_evidence() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF TG_TABLE_NAME='clinical_incidents' AND TG_OP='UPDATE' AND ROW(NEW.id,NEW.source_visit_id,NEW.clinic_id,NEW.location_id,NEW.state,NEW.reported_by,NEW.reported_at,NEW.reason_code) IS NOT DISTINCT FROM ROW(OLD.id,OLD.source_visit_id,OLD.clinic_id,OLD.location_id,OLD.state,OLD.reported_by,OLD.reported_at,OLD.reason_code) AND NEW.version=OLD.version+1 THEN RETURN NEW; END IF;
 RAISE EXCEPTION 'incident evidence is immutable' USING ERRCODE='23514'; END $$;
CREATE TRIGGER incident_immutable BEFORE UPDATE OR DELETE ON clinical_schema.clinical_incidents FOR EACH ROW EXECUTE FUNCTION clinical_schema.guard_incident_evidence();
CREATE TRIGGER restriction_immutable BEFORE UPDATE OR DELETE ON clinical_schema.incident_restrictions FOR EACH ROW EXECUTE FUNCTION clinical_schema.guard_incident_evidence();
CREATE FUNCTION clinical_schema.guard_restriction_projection() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF OLD.safety_restricted AND NOT NEW.safety_restricted OR NEW.restriction_generation<OLD.restriction_generation THEN RAISE EXCEPTION 'restriction cannot be released' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;
CREATE TRIGGER restriction_monotonic BEFORE UPDATE ON clinical_schema.visits FOR EACH ROW EXECUTE FUNCTION clinical_schema.guard_restriction_projection();
CREATE FUNCTION clinical_schema.guard_restricted_clinical_write() RETURNS trigger LANGUAGE plpgsql AS $$ DECLARE blocked boolean; BEGIN
 SELECT safety_restricted OR EXISTS(SELECT 1 FROM clinical_schema.incident_restrictions r WHERE r.source_visit_id=v.id) INTO blocked FROM clinical_schema.visits v WHERE v.id=NEW.visit_id FOR SHARE;
 IF blocked THEN RAISE EXCEPTION 'restricted clinical content' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;
CREATE TRIGGER restriction_result_write BEFORE INSERT OR UPDATE ON clinical_schema.visit_results FOR EACH ROW EXECUTE FUNCTION clinical_schema.guard_restricted_clinical_write();
CREATE TRIGGER restriction_amendment_write BEFORE INSERT ON clinical_schema.visit_result_amendments FOR EACH ROW EXECUTE FUNCTION clinical_schema.guard_restricted_clinical_write();
CREATE FUNCTION clinical_schema.validate_incident_scope() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF TG_TABLE_NAME='clinical_incidents' THEN
 IF NOT EXISTS(SELECT 1 FROM clinical_schema.visits v WHERE v.id=NEW.source_visit_id AND v.clinic_id=NEW.clinic_id AND v.location_id=NEW.location_id) THEN RAISE EXCEPTION 'incident scope mismatch' USING ERRCODE='23514'; END IF;
 ELSE
 IF NOT EXISTS(SELECT 1 FROM clinical_schema.clinical_incidents i JOIN clinical_schema.visits v ON v.id=i.source_visit_id WHERE i.id=NEW.incident_id AND i.source_visit_id=NEW.source_visit_id AND v.safety_restricted AND v.restriction_generation=NEW.generation) THEN RAISE EXCEPTION 'restriction scope mismatch' USING ERRCODE='23514'; END IF;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER incident_scope BEFORE INSERT ON clinical_schema.clinical_incidents FOR EACH ROW EXECUTE FUNCTION clinical_schema.validate_incident_scope();
CREATE TRIGGER restriction_scope BEFORE INSERT ON clinical_schema.incident_restrictions FOR EACH ROW EXECUTE FUNCTION clinical_schema.validate_incident_scope();
`);
exports.down=()=>{throw Error('Forward-only clinical containment; preserve restrictions and immutable evidence');};
