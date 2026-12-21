/* Forward-only isolated clinical workflow. Does not backfill actual start or doctor identity. */
exports.shorthands = undefined;
exports.up = pgm => pgm.sql(`
  CREATE TABLE clinical_schema.workflow_environment (
    singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
    synthetic_marker text NOT NULL CHECK(synthetic_marker='CLINICAL_WORKFLOW_01_SYNTHETIC'),
    admission_ready boolean NOT NULL DEFAULT false
  );
  ALTER TABLE clinical_schema.visit_results ADD COLUMN create_content_fingerprint text, ADD COLUMN publish_expected_version integer;
  -- No environment marker inserted by migration; every environment starts closed.
  CREATE TABLE clinical_schema.doctor_identity_links (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES identity_schema.users(id),
    doctor_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    location_id uuid NOT NULL REFERENCES clinic_schema.clinic_locations(id),
    verified_by uuid NOT NULL REFERENCES identity_schema.users(id),
    verified_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    verification_source text NOT NULL CHECK(verification_source IN ('SYNTHETIC_FIXTURE','VERIFIED_STAFFING')),
    active boolean NOT NULL DEFAULT true,
    FOREIGN KEY(doctor_id,location_id) REFERENCES catalog_schema.doctors(id,clinic_location_id),
    FOREIGN KEY(staff_id,location_id) REFERENCES clinic_schema.clinic_staff(id,clinic_location_id),
    UNIQUE(id,user_id,location_id)
  );
  CREATE UNIQUE INDEX doctor_identity_active_user_location ON clinical_schema.doctor_identity_links(user_id,location_id) WHERE active;
  CREATE UNIQUE INDEX doctor_identity_active_doctor ON clinical_schema.doctor_identity_links(doctor_id) WHERE active;
  CREATE UNIQUE INDEX doctor_identity_active_staff ON clinical_schema.doctor_identity_links(staff_id) WHERE active;
  CREATE TABLE clinical_schema.appointment_assignments (
    appointment_id uuid PRIMARY KEY REFERENCES booking_schema.appointments(id),
    link_id uuid NOT NULL,
    user_id uuid NOT NULL,
    location_id uuid NOT NULL,
    planned_start timestamptz NOT NULL,
    planned_end timestamptz NOT NULL CHECK(planned_end>planned_start),
    generation integer NOT NULL CHECK(generation>0),
    active boolean NOT NULL DEFAULT true,
    FOREIGN KEY(link_id,user_id,location_id) REFERENCES clinical_schema.doctor_identity_links(id,user_id,location_id),
    EXCLUDE USING gist(user_id WITH =,tstzrange(planned_start,planned_end,'[)') WITH &&) WHERE(active)
  );
  CREATE TABLE clinical_schema.assignment_history (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id uuid NOT NULL REFERENCES booking_schema.appointments(id),
    generation integer NOT NULL,
    previous_user_id uuid REFERENCES identity_schema.users(id),
    user_id uuid NOT NULL REFERENCES identity_schema.users(id),
    actor_id uuid NOT NULL REFERENCES identity_schema.users(id),
    reason text NOT NULL CHECK(char_length(btrim(reason)) BETWEEN 3 AND 500),
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    UNIQUE(appointment_id,generation)
  );
  CREATE TABLE clinical_schema.patient_attestations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id uuid NOT NULL REFERENCES booking_schema.appointments(id),
    pet_id uuid NOT NULL REFERENCES pet_schema.pets(id),
    actor_id uuid NOT NULL REFERENCES identity_schema.users(id),
    assignment_generation integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    expires_at timestamptz NOT NULL DEFAULT clock_timestamp()+interval '30 minutes',
    UNIQUE(id,appointment_id,pet_id,actor_id)
  );
  ALTER TABLE clinical_schema.visits
    DROP CONSTRAINT visits_status_check,
    DROP CONSTRAINT visits_time_check,
    ALTER COLUMN completed_at DROP NOT NULL,
    ALTER COLUMN completed_by DROP NOT NULL,
    ADD COLUMN started_at timestamptz,
    ADD COLUMN started_by uuid REFERENCES identity_schema.users(id),
    ADD COLUMN ended_at timestamptz,
    ADD COLUMN ended_by uuid REFERENCES identity_schema.users(id),
    ADD COLUMN active_user_id uuid REFERENCES identity_schema.users(id),
    ADD COLUMN version integer NOT NULL DEFAULT 1 CHECK(version>0),
    ADD COLUMN policy_revision text NOT NULL DEFAULT 'LEGACY_COMPLETION',
    ADD COLUMN patient_attestation_id uuid REFERENCES clinical_schema.patient_attestations(id),
    ADD COLUMN incomplete_reason text,
    ADD COLUMN incomplete_explanation text CHECK(incomplete_explanation IS NULL OR char_length(btrim(incomplete_explanation)) BETWEEN 3 AND 500),
    ADD COLUMN safety_restricted boolean NOT NULL DEFAULT false,
    ADD CONSTRAINT visits_patient_attestation_context_fkey FOREIGN KEY(patient_attestation_id,appointment_id,pet_id,started_by) REFERENCES clinical_schema.patient_attestations(id,appointment_id,pet_id,actor_id),
    ADD CONSTRAINT visits_workflow_state_check CHECK (
      (policy_revision='LEGACY_COMPLETION' AND status='COMPLETED' AND completed_at IS NOT NULL AND completed_by IS NOT NULL
       AND completed_at>=created_at AND started_at IS NULL AND started_by IS NULL AND active_user_id IS NULL)
      OR
      (policy_revision='CLINICAL_WORKFLOW_01' AND started_at IS NOT NULL AND started_by IS NOT NULL
       AND patient_attestation_id IS NOT NULL AND started_at>=created_at AND (
         (status='IN_PROGRESS' AND active_user_id IS NOT NULL AND completed_at IS NULL AND completed_by IS NULL AND ended_at IS NULL AND ended_by IS NULL AND incomplete_reason IS NULL)
         OR (status='COMPLETED' AND active_user_id IS NULL AND completed_at>=started_at AND completed_by IS NOT NULL AND ended_at=completed_at AND ended_by=completed_by AND incomplete_reason IS NULL)
         OR (status='INCOMPLETE' AND active_user_id IS NULL AND completed_at IS NULL AND completed_by IS NULL AND ended_at>=started_at AND ended_by IS NOT NULL
          AND incomplete_reason IN ('OWNER_LEFT_EARLY','CONSULTATION_INTERRUPTED','EXAMINATION_NOT_POSSIBLE','OTHER_CLINICAL_INCOMPLETE')
          AND (incomplete_reason<>'OTHER_CLINICAL_INCOMPLETE' OR char_length(btrim(incomplete_explanation)) BETWEEN 3 AND 500))
       )) IS TRUE
    );
  CREATE UNIQUE INDEX visits_one_active_clinician ON clinical_schema.visits(active_user_id) WHERE status='IN_PROGRESS';
  CREATE TABLE clinical_schema.clinical_transfers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id uuid NOT NULL REFERENCES booking_schema.appointments(id),
    kind text NOT NULL CHECK(kind IN ('HANDOFF','DOCUMENT_DELEGATION')),
    target_link_id uuid NOT NULL REFERENCES clinical_schema.doctor_identity_links(id),
    assignment_generation integer NOT NULL,
    initiated_by uuid NOT NULL REFERENCES identity_schema.users(id),
    reason text NOT NULL CHECK(char_length(btrim(reason)) BETWEEN 3 AND 500),
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    cancelled_at timestamptz,
    cancelled_by uuid REFERENCES identity_schema.users(id),
    cancellation_reason text CHECK(cancellation_reason IS NULL OR char_length(btrim(cancellation_reason)) BETWEEN 3 AND 500),
    accepted_at timestamptz,
    accepted_by uuid REFERENCES identity_schema.users(id),
    CHECK((accepted_at IS NULL)=(accepted_by IS NULL))
  );
  CREATE UNIQUE INDEX transfers_one_pending ON clinical_schema.clinical_transfers(appointment_id) WHERE accepted_at IS NULL AND cancelled_at IS NULL;
  CREATE TABLE clinical_schema.document_delegations (
    visit_id uuid PRIMARY KEY REFERENCES clinical_schema.visits(id),
    user_id uuid NOT NULL REFERENCES identity_schema.users(id),
    transfer_id uuid NOT NULL UNIQUE REFERENCES clinical_schema.clinical_transfers(id),
    generation integer NOT NULL CHECK(generation>0)
  );
  CREATE TABLE clinical_schema.result_edit_revisions (
    result_id uuid NOT NULL REFERENCES clinical_schema.visit_results(id),
    version integer NOT NULL,
    editor_id uuid NOT NULL REFERENCES identity_schema.users(id),
    clinical_summary text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY(result_id,version)
  );
  CREATE TABLE clinical_schema.documentation_escalations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    visit_id uuid NOT NULL REFERENCES clinical_schema.visits(id),
    actor_id uuid NOT NULL REFERENCES identity_schema.users(id),
    reason text NOT NULL CHECK(char_length(btrim(reason)) BETWEEN 3 AND 500),
    created_at timestamptz NOT NULL DEFAULT clock_timestamp()
  );
  CREATE FUNCTION clinical_schema.protect_workflow_history() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN RAISE EXCEPTION 'CLINICAL_WORKFLOW_HISTORY_IMMUTABLE' USING ERRCODE='23514'; END $$;
  CREATE TRIGGER assignment_history_immutable BEFORE UPDATE OR DELETE ON clinical_schema.assignment_history FOR EACH ROW EXECUTE FUNCTION clinical_schema.protect_workflow_history();
  CREATE TRIGGER result_revisions_immutable BEFORE UPDATE OR DELETE ON clinical_schema.result_edit_revisions FOR EACH ROW EXECUTE FUNCTION clinical_schema.protect_workflow_history();
  CREATE TRIGGER attestations_immutable BEFORE UPDATE OR DELETE ON clinical_schema.patient_attestations FOR EACH ROW EXECUTE FUNCTION clinical_schema.protect_workflow_history();
  CREATE TRIGGER escalations_immutable BEFORE UPDATE OR DELETE ON clinical_schema.documentation_escalations FOR EACH ROW EXECUTE FUNCTION clinical_schema.protect_workflow_history();
  CREATE FUNCTION clinical_schema.guard_workflow_visit() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    IF OLD.policy_revision='CLINICAL_WORKFLOW_01' THEN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'CLINICAL_VISIT_RETAIN_REQUIRED' USING ERRCODE='23514'; END IF;
      IF ROW(NEW.id,NEW.appointment_id,NEW.booking_hold_id,NEW.owner_id,NEW.pet_id,NEW.clinic_id,NEW.location_id,NEW.slot_id,NEW.started_at,NEW.started_by,NEW.created_at,NEW.policy_revision,NEW.patient_attestation_id)
         IS DISTINCT FROM ROW(OLD.id,OLD.appointment_id,OLD.booking_hold_id,OLD.owner_id,OLD.pet_id,OLD.clinic_id,OLD.location_id,OLD.slot_id,OLD.started_at,OLD.started_by,OLD.created_at,OLD.policy_revision,OLD.patient_attestation_id) THEN
        RAISE EXCEPTION 'CLINICAL_VISIT_CONTEXT_IMMUTABLE' USING ERRCODE='23514';
      END IF;
      IF OLD.status<>'IN_PROGRESS' AND ROW(NEW.status,NEW.completed_at,NEW.completed_by,NEW.ended_at,NEW.ended_by,NEW.incomplete_reason,NEW.incomplete_explanation,NEW.active_user_id)
        IS DISTINCT FROM ROW(OLD.status,OLD.completed_at,OLD.completed_by,OLD.ended_at,OLD.ended_by,OLD.incomplete_reason,OLD.incomplete_explanation,OLD.active_user_id) THEN
        RAISE EXCEPTION 'CLINICAL_TERMINAL_OUTCOME_IMMUTABLE' USING ERRCODE='23514';
      END IF;
    END IF;
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END $$;
  CREATE TRIGGER visits_workflow_guard BEFORE UPDATE OR DELETE ON clinical_schema.visits FOR EACH ROW EXECUTE FUNCTION clinical_schema.guard_workflow_visit();
  CREATE FUNCTION clinical_schema.record_result_revision() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    IF TG_OP='INSERT' OR (NEW.status='DRAFT' AND NEW.version IS DISTINCT FROM OLD.version) THEN
      IF EXISTS(SELECT 1 FROM clinical_schema.visits WHERE id=NEW.visit_id AND policy_revision='CLINICAL_WORKFLOW_01') THEN
        INSERT INTO clinical_schema.result_edit_revisions(result_id,version,editor_id,clinical_summary)
          VALUES(NEW.id,NEW.version,current_setting('app.clinical_editor_id')::uuid,NEW.clinical_summary);
      END IF;
    END IF;
    RETURN NEW;
  END $$;
  CREATE TRIGGER result_edit_revision AFTER INSERT OR UPDATE ON clinical_schema.visit_results FOR EACH ROW EXECUTE FUNCTION clinical_schema.record_result_revision();

  CREATE FUNCTION clinical_schema.guard_appointment_workflow() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    IF EXISTS(SELECT 1 FROM clinical_schema.visits v WHERE v.appointment_id=OLD.id AND v.policy_revision='CLINICAL_WORKFLOW_01') THEN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'STARTED_APPOINTMENT_RETAIN_REQUIRED' USING ERRCODE='23514'; END IF;
      IF ROW(NEW.id,NEW.hold_id,NEW.owner_id,NEW.pet_id,NEW.clinic_location_id,NEW.slot_id) IS DISTINCT FROM ROW(OLD.id,OLD.hold_id,OLD.owner_id,OLD.pet_id,OLD.clinic_location_id,OLD.slot_id)
        OR NEW.status NOT IN ('CONFIRMED','COMPLETED','INCOMPLETE') THEN
        RAISE EXCEPTION 'STARTED_APPOINTMENT_CONTEXT_IMMUTABLE' USING ERRCODE='23514';
      END IF;
    ELSIF TG_OP='UPDATE' AND (NEW.slot_id IS DISTINCT FROM OLD.slot_id OR NEW.status IN ('CANCELLED','CLINIC_CANCELLED')) THEN
      UPDATE clinical_schema.appointment_assignments SET active=false WHERE appointment_id=OLD.id AND active;
    END IF;
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;RETURN NEW;
  END $$;
  CREATE TRIGGER appointment_workflow_guard BEFORE UPDATE OR DELETE ON booking_schema.appointments FOR EACH ROW EXECUTE FUNCTION clinical_schema.guard_appointment_workflow();
  CREATE FUNCTION clinical_schema.guard_hold_workflow() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    IF EXISTS(SELECT 1 FROM clinical_schema.visits v WHERE v.booking_hold_id=OLD.id AND v.policy_revision='CLINICAL_WORKFLOW_01') THEN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'STARTED_HOLD_RETAIN_REQUIRED' USING ERRCODE='23514'; END IF;
      IF ROW(NEW.id,NEW.owner_id,NEW.pet_id,NEW.slot_id) IS DISTINCT FROM ROW(OLD.id,OLD.owner_id,OLD.pet_id,OLD.slot_id) OR NEW.state NOT IN ('CONFIRMED','COMPLETED') THEN
        RAISE EXCEPTION 'STARTED_HOLD_CONTEXT_IMMUTABLE' USING ERRCODE='23514';
      END IF;
    END IF;
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;RETURN NEW;
  END $$;
  CREATE TRIGGER hold_workflow_guard BEFORE UPDATE OR DELETE ON booking_schema.booking_holds FOR EACH ROW EXECUTE FUNCTION clinical_schema.guard_hold_workflow();
  -- DB invariant as well as API guard: active/incomplete encounters cannot publish.
  CREATE FUNCTION clinical_schema.guard_result_publication() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    IF NEW.status='PUBLISHED' AND EXISTS(SELECT 1 FROM clinical_schema.visits WHERE id=NEW.visit_id AND (status<>'COMPLETED' OR safety_restricted)) THEN
      RAISE EXCEPTION 'CLINICAL_PUBLICATION_TERMINAL_REQUIRED' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
  END $$;
  CREATE TRIGGER result_publication_state BEFORE INSERT OR UPDATE ON clinical_schema.visit_results FOR EACH ROW EXECUTE FUNCTION clinical_schema.guard_result_publication();
`);
exports.down = () => { throw new Error('CLINICAL_WORKFLOW_FORWARD_FIX_ONLY_RETAIN_HISTORY'); };
