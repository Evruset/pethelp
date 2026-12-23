-- Local preview only. The name is kept after switching the validated database into place.
\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
 IF current_database() NOT IN ('vetora_winter_stage','vetora_preview_live')
   OR (SELECT count(*) FROM clinic_schema.clinic_staff WHERE source='VETORA_WINTER_26')<>50
 THEN RAISE EXCEPTION 'Expected local winter preview'; END IF;
END $$;
-- Include held/booked slots outside the existing partial index on OPEN slots.
CREATE INDEX IF NOT EXISTS winter_doctor_overlap ON clinic_schema.appointment_slots(doctor_id,ends_at,starts_at);
CREATE INDEX IF NOT EXISTS winter_location_service ON clinic_schema.appointment_slots(clinic_location_id,service_id,starts_at)
 WHERE state='OPEN' AND capacity-booked_count-held_count>0;
ANALYZE clinic_schema.appointment_slots;
COMMIT;
