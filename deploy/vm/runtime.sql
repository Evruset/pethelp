-- Apply after migrations. The runtime is not a member of the owner or OCR executor role.
BEGIN;
SET LOCAL ROLE vethelp;
GRANT USAGE ON SCHEMA identity_schema, booking_schema, clinic_schema, catalog_schema,
  pet_schema, clinical_schema, medical_schema, audit_schema, telemed_schema TO vethelp_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA identity_schema,
  booking_schema, clinic_schema, catalog_schema, pet_schema, clinical_schema,
  medical_schema TO vethelp_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA identity_schema, booking_schema,
  clinic_schema, catalog_schema, pet_schema, clinical_schema, medical_schema, audit_schema TO vethelp_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shared_rate_limit_windows TO vethelp_runtime;
GRANT SELECT, INSERT ON ALL TABLES IN SCHEMA audit_schema TO vethelp_runtime;
-- The existing owner diary query joins these tables even when telemedicine is disabled.
GRANT SELECT ON telemed_schema.telemed_sessions, telemed_schema.telemed_cases TO vethelp_runtime;
REVOKE INSERT, UPDATE, DELETE ON pet_schema.ocr_attempt_byte_receipts,
  pet_schema.ocr_result_byte_bindings FROM vethelp_runtime;
COMMIT;
