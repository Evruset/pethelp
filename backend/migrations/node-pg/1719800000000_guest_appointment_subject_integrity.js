exports.shorthands=undefined;
exports.up=pgm=>pgm.sql(`
 ALTER TABLE booking_schema.booking_holds ADD CONSTRAINT booking_hold_subject_identity UNIQUE(id,subject_kind);
 ALTER TABLE booking_schema.appointments ADD CONSTRAINT appointment_hold_subject_identity
   FOREIGN KEY(hold_id,subject_kind) REFERENCES booking_schema.booking_holds(id,subject_kind);
`);
exports.down=pgm=>pgm.sql(`
 ALTER TABLE booking_schema.appointments DROP CONSTRAINT appointment_hold_subject_identity;
 ALTER TABLE booking_schema.booking_holds DROP CONSTRAINT booking_hold_subject_identity;
`);
