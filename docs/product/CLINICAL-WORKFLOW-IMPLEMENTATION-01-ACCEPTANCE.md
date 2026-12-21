# Clinical workflow — machine acceptance

2026-10-21 · **IMPLEMENTED_AND_VERIFIED_IN_ISOLATION**. Label for fresh execution below: **ISOLATED_BACKEND_VERIFIED**. [Authorization](CLINICAL-WORKFLOW-IMPLEMENTATION-01-AUTHORIZATION.md) · [Implementation/files](CLINICAL-WORKFLOW-IMPLEMENTATION-01.md) · [Gallery](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/index.html) · [Commands/counts](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/checks.json).

PASS means the named bounded synthetic checks passed, not exhaustive security proof, clinical correctness or human acceptance. No production data was involved. Legacy accepted 02C public booking journeys are labelled HISTORICAL_REPLAY; relevant shared backend regressions were rerun fresh.

## Scenario evidence

| Scenario | Actual execution and verdict |
|---|---|
| E2E-01 assignment | PASS: canonical Owner booking, browser clinic confirmation, verified C selection, assignment UI/readback; real HTTP assignment/reassignment and history checks |
| E2E-02 normal consultation | PASS: browser patient verification/start; stable visit; create/save/edit during IN_PROGRESS; independent complete and publication; Owner published-only health screen; SQL IDs/times/versions/diary |
| E2E-03 early completion | PASS: actual completed end precedes planned end; booked_count remains1; schedule BOOKED readback, no resold remaining interval |
| E2E-04 overrun | PASS through real PG/HTTP fixture: draft editing beyond planned end; no automatic terminal transition; next encounter denied for same clinician; explicit terminal transition. Browser active draft independently exercised |
| E2E-05 incomplete | PASS: browser B draft → acknowledged D handoff → explicit INCOMPLETE; SQL ended_at populated/completed_at NULL, original B author, D editor, DRAFT preserved, publication disabled; actual Owner detail says «Не завершён / Готовится» |
| E2E-06 no-show | PASS: target after slot end; no visit/result and occupied slot in SQL; clinic browser metadata; negative/race HTTP; role projections use authoritative states. No clinical record fabricated |
| E2E-07 prestart reassignment | PASS PG/HTTP: concurrent first assignment serialized; A→B generation change, stale A start denied, B proof/start authorized; Owner parser and backend assignment projection checks |
| E2E-08 handoff/delegation | PASS browser acknowledged B→D handoff and old B save404 with local text retained; PG/HTTP competing acceptance/edit, provenance; narrow completed-document delegation works when original physician membership revoked |
| E2E-09 patient/authority prevention | PASS focused unit + PG/HTTP: mismatched immutable context/proof, closed proof shape, foreign scope/assignment, revoked membership, source/patient rewrite constraints and restricted read/write/publish. No wrong-patient publication. Does not close D04.2 |
| E2E-10 lost response/concurrency | PASS: real save commit then dropped response; retained text/readback; actual competing PATCH creates409, publication blocked until explicit resolution; workflow commit/drop/reload/retry same key/body; SQL exactly one event for replay key; concurrent start/terminal/assignment/cancel/no-show and active-user guards |
| E2E-11 booking regression | PASS bounded: existing guest clinic-first/service-first browser journeys HISTORICAL_REPLAY from UX-EXPERIENCE-02C; 16 fresh shared PG/HTTP guest/FIFO/receipt/expiry/capacity cases; canonical browser Owner booking and clinic confirmation fresh. No invented new public-browser run |
| E2E-12 legacy compatibility | PASS: populated synthetic predecessor fixture → additive migration; unchanged published source, immutable amendment, diary, audit/outbox and NULL actual start; repeat up/checksums/negative constraints; three real feature-off HTTP reads200; target legacy-writer bypass denied |

[API scenario list (14)](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/api-integration.json) · [negative/race matrix (16)](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/safety-matrix.json) · [normal browser](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/browser.json) · [exceptions](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/browser-exceptions.json) · [original-command recovery](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/browser-command-recovery.json) · [SQL](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/browser-sql-readback.json).

## Technical checks

| Check | Verdict |
|---|---|
| Backend targeted units | PASS, 47 tests /3 suites |
| Real workflow normal integration | PASS, 1 test with14 named scenarios |
| Real workflow negative/race integration | PASS, 1 focused test with16 named cases, other normal test intentionally skipped; includes current admin downgrade denial for transfer/cancel-transfer |
| Guest/FIFO regression | PASS, 16 real integration tests on another empty owned DB |
| Owner affected tests | PASS, 32 across3 suites; updated parser22 passes with6 added cases; 38 unique affected tests, not54 |
| Backend build | PASS after last authority repair |
| Portal/Owner typechecks | PASS; portal rerun sequentially after design-system temporary-probe interference |
| OpenAPI export/parity | PASS: 36 persisted successful command responses, eight command kinds, live overview/tasks, closed request union/header negatives. Success cancel-transfer branch not sampled |
| Migration/legacy compatibility | PASS, 77 migrations; populated fixture and repeated/checksum/constraint checks; feature-off real HTTP read3×200 |
| Design-system gates | PASS, 3 subtests; no new detected static style violations. Existing registered styling debt remains |
| Responsive browser | PASS, 56 unique screen/width cases at390/430/768/1024/1440/1920/2048: clinic assignment, schedule, oversight; vet active draft/published/incomplete; Owner health/incomplete detail |
| Focused browser accessibility | PASS for tested states: Axe serious/critical0; stable-layout outer overflow0; actual Chrome zoom200% for vet published and Owner appointments; visible keyboard focus. Clinical confirmations are inline groups; reused canonical booking dialog is not redesigned. No claim of exhaustive screen-reader/modal audit |
| Independent technical review | PASS bounded: safety_review and contract_review; current-role downgrade veto repaired and regression green; no remaining reported P0/P1 |
| Git whitespace | PASS, git diff --check exit0; no commit/staging |

[Responsive](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/final-responsive.json) · [Owner detail](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/owner-detail.json) · [actual zoom/focus](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/zoom.json) · [static gate](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/static-gates.json).

## Exit gates

All PASS gates below apply **only to the isolated synthetic target and demonstrated bounded evidence**.

| Gate family | Result and evidence |
|---|---|
| PO_IMPLEMENTATION_AUTHORIZATION | PASS, explicit named revision and decision IDs in AUTHORIZATION |
| DOCTOR_IDENTITY_LINK; CLINIC_DOCTOR_ASSIGNMENT; ASSIGNMENT_CONFLICT_PREVENTION; ASSIGNED_DOCTOR_AUTHORITY; CONTROLLED_REASSIGNMENT; CLINICAL_HANDOFF; DOCUMENT_DELEGATION | PASS, new migration +14 API scenarios +16 negative/race cases +browser handoff |
| EXPLICIT_VISIT_START; IN_PROGRESS_PERSISTENCE; DRAFT_BEFORE_COMPLETION; DRAFT_VERSION_AND_AUTHOR_PROVENANCE; VETERINARIAN_COMPLETION; SEPARATE_DOCUMENT_PUBLICATION | PASS, actual browser sequence and PG/HTTP/SQL |
| EARLY_COMPLETION; OVERRUN_CONCURRENCY_GUARD; INCOMPLETE_OUTCOME; NO_SHOW_AFTER_SLOT_END; PATIENT_ATTESTATION; SLOT_OCCUPANCY_PRESERVED | PASS, API/race cases, exception browser, SQL |
| CLINIC_ASSIGNMENT_UX; VETERINARIAN_IN_CONSULTATION_UX; OWNER_VISIT_STATUS_PROJECTION; OWNER_PUBLISHED_ONLY_DIARY; UNPUBLISHED_DOCUMENT_OVERSIGHT | PASS, actual role screens and metadata/privacy tests |
| DESIGN_SYSTEM_CONFORMANCE; RESPONSIVE_UX; FOCUSED_ACCESSIBILITY | PASS within static/browser scope above; no native/human acceptance inferred |
| ISOLATED_DB_SAFETY; SCHEMA_MIGRATION_COMPATIBILITY; LEGACY_WRITER_FENCE; RBAC_ABAC_NEGATIVE_TESTS; IDEMPOTENCY_AND_CONCURRENCY | PASS, exact owned endpoint/DB guards and focused real tests |
| OPENAPI_RUNTIME_PARITY; CLINICAL_END_TO_END; GUEST_OWNER_BOOKING_REGRESSION; INDEPENDENT_TECHNICAL_REVIEW | PASS within documented sampling and historical/fresh split |

## Unapproved or unverified gates

| Gate | Required retained state |
|---|---|
| G01_NORMATIVE_RECONCILIATION | BLOCKED_EXTERNAL_AUTHORITY |
| D04_2_CLINICAL_APPROVAL | PENDING; D04.2 NOT_APPROVED / NOT_VERIFIED |
| WRONG_PATIENT_FULL_CONTAINMENT | BLOCKED_CLINICAL_APPROVAL |
| REAL_MEDICAL_DATA_PERMISSION | NOT_AUTHORIZED |
| RELEASE_PERMISSION / PRODUCTION_RELEASE | NOT_AUTHORIZED |
| REAL_CLINICAL_PILOT | BLOCKED |
| HUMAN_CLINICAL_UAT | PENDING |
| PRODUCT_OWNER_VISUAL_ACCEPTANCE | PENDING |
| NATIVE_ACCESSIBILITY | NOT_VERIFIED |
| PRODUCTION_OPERATIONAL_READINESS | NOT_VERIFIED |
| PILOT_GO_LIVE | NOT_AUTHORIZED |

**IMPLEMENTED_NOT_VERIFIED:** no known remaining required implementation component in the authorized synthetic slice; unsampled branches and broader audits are explicitly limited above. **BLOCKED_PRODUCT_OR_CLINICAL_DECISION:** full D04.2 containment/correction and publication policy for incomplete examinations. **BLOCKED_EXTERNAL_AUTHORITY:** G01. **NOT_AUTHORIZED_FOR_RELEASE:** all real clinical/pilot/production operation.

Known residual defects: no open evidence-backed P0/P1 in the reviewed slice. P2 verification debt includes native/screen-reader coverage and broader design-system migration; testing cannot certify all possible races. No electronic medical signature, incident procedure, unrestricted medical-history access, automatic publication/SLA, or full MIS was invented.

Recommended next bounded goal: G01 authoritative reconciliation plus separate D04.2 clinical policy decision and its explicit verification criteria. Human acceptance must be performed by the responsible people, not simulated by these checks.
