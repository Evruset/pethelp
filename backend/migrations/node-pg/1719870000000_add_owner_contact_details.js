exports.up = pgm => pgm.sql(`
  ALTER TABLE identity_schema.owner_identities
    ADD COLUMN display_name varchar(160),
    ADD COLUMN email varchar(254);
`);

exports.down = pgm => pgm.sql(`
  LOCK TABLE identity_schema.owner_identities IN ACCESS EXCLUSIVE MODE;
  DO $$ BEGIN
    IF EXISTS (SELECT FROM identity_schema.owner_identities WHERE display_name IS NOT NULL OR email IS NOT NULL) THEN
      RAISE EXCEPTION 'Cannot drop populated owner contact fields';
    END IF;
  END $$;
  ALTER TABLE identity_schema.owner_identities DROP COLUMN display_name, DROP COLUMN email;
`);
