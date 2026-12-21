# 01A API checkpoint — incomplete acceptance

GET/POST `/v1/clinic/:clinicId/locations/:locationId/visits/:visitId/clinical-incidents` is JWT/role guarded and no-store. BFF mirrors the path under `/api/clinic/...`. Current scoped DB grant is mandatory; role alone is insufficient. Only the dedicated synthetic environment is enabled.

GET returns source visit ID, restricted flag, restrictionGeneration, canReport/canRestrict and safe OPEN incident metadata. No diagnosis, patient details, document text or audit evidence reader.

POST closed bodies: `{action:REPORT|REPORT_AND_RESTRICT, expectedGeneration, reasonCode:SUSPECTED_PATIENT_MISMATCH}` or `{action:RESTRICT, expectedGeneration, reasonCode:SUSPECTED_PATIENT_MISMATCH, incidentId}`. `If-Match` is the incident version (0 for creation); `Idempotency-Key` and `X-Correlation-ID` are UUIDs. Outcome is REPORT_RECORDED or RESTRICTION_APPLIED. Current authority precedes replay; changed payload/key returns 409. Safe metadata replay does not return clinical text. No correction, release, notification or closure endpoint.

Persisted content-denial gate is independent of command feature flags. Owner diary adds `restrictedClinicalContent:boolean`; affected summary and clinicalEntries disappear while unrelated records remain. Workflow overview adds safetyRestricted/restrictionGeneration. Restricted direct result access returns concealed 404. Existing clinical state conflicts remain 409. Lock-timeout/deadlock error mapping and complete OpenAPI response/oneOf schemas remain acceptance gaps. OpenAPI export executed successfully; contract assertions are not complete.
