/* eslint-disable */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    -- Existing profiles have no verified identity. Only an explicit link grants access.
    ALTER TABLE clinic_schema.clinic_staff
      ADD COLUMN employee_id uuid REFERENCES identity_schema.users(id);

    CREATE UNIQUE INDEX clinic_staff_location_employee_idx
      ON clinic_schema.clinic_staff (clinic_location_id, employee_id)
      WHERE employee_id IS NOT NULL;

    CREATE TABLE clinic_schema.staff_working_hours (
      staff_id uuid NOT NULL REFERENCES clinic_schema.clinic_staff(id) ON DELETE CASCADE,
      weekday integer NOT NULL CHECK (weekday BETWEEN 0 AND 6),
      opens_at time,
      closes_at time,
      active boolean NOT NULL,
      PRIMARY KEY (staff_id, weekday),
      CHECK ((active AND opens_at IS NOT NULL AND closes_at IS NOT NULL AND opens_at < closes_at)
             OR (NOT active AND opens_at IS NULL AND closes_at IS NULL))
    );

    CREATE TABLE clinic_schema.staff_schedule_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      staff_id uuid NOT NULL REFERENCES clinic_schema.clinic_staff(id) ON DELETE CASCADE,
      requested_by uuid NOT NULL REFERENCES identity_schema.users(id),
      expected_version integer NOT NULL CHECK (expected_version > 0),
      kind text NOT NULL CHECK (kind IN ('CONFIRM', 'CHANGE')),
      days jsonb,
      status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      resolved_by uuid REFERENCES identity_schema.users(id),
      resolved_at timestamptz,
      CHECK ((kind = 'CONFIRM' AND days IS NULL) OR
             (kind = 'CHANGE' AND days IS NOT NULL AND jsonb_typeof(days) = 'array' AND jsonb_array_length(days) = 7)),
      CHECK ((status = 'PENDING' AND resolved_by IS NULL AND resolved_at IS NULL) OR
             (status <> 'PENDING' AND resolved_by IS NOT NULL AND resolved_at IS NOT NULL))
    );

    CREATE INDEX staff_schedule_requests_staff_created_idx
      ON clinic_schema.staff_schedule_requests (staff_id, created_at DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE clinic_schema.staff_schedule_requests;
    DROP TABLE clinic_schema.staff_working_hours;
    ALTER TABLE clinic_schema.clinic_staff DROP COLUMN employee_id;
  `);
};
