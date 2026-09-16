exports.shorthands = undefined;

exports.up = (pgm) => pgm.sql(`
  ALTER TABLE clinic_schema.clinic_staff
    ADD COLUMN break_start time,
    ADD COLUMN break_end time,
    ADD CONSTRAINT staff_break_interval CHECK (
      (break_start IS NULL AND break_end IS NULL) OR
      (break_start IS NOT NULL AND break_end IS NOT NULL AND break_start < break_end)
    );

  CREATE TABLE clinic_schema.staff_schedule_exceptions (
    staff_id uuid NOT NULL REFERENCES clinic_schema.clinic_staff(id) ON DELETE CASCADE,
    local_date date NOT NULL,
    opens_at time,
    closes_at time,
    reason varchar(100) NOT NULL DEFAULT '',
    PRIMARY KEY (staff_id, local_date),
    CHECK ((opens_at IS NULL AND closes_at IS NULL) OR
           (opens_at IS NOT NULL AND closes_at IS NOT NULL AND opens_at < closes_at))
  );
`);

exports.down = (pgm) => pgm.sql(`
  LOCK TABLE clinic_schema.clinic_staff, clinic_schema.staff_schedule_exceptions IN ACCESS EXCLUSIVE MODE;
  DO $$ BEGIN
    IF EXISTS (SELECT FROM clinic_schema.clinic_staff WHERE break_start IS NOT NULL)
       OR EXISTS (SELECT FROM clinic_schema.staff_schedule_exceptions) THEN
      RAISE EXCEPTION 'Cannot drop configured physician breaks or date exceptions';
    END IF;
  END $$;
  DROP TABLE clinic_schema.staff_schedule_exceptions;
  ALTER TABLE clinic_schema.clinic_staff DROP COLUMN break_start, DROP COLUMN break_end;
`);
