# CLINICAL-SAFETY-01A-BROWSER-01

2026-10-25. **PARTIAL/BLOCKED — browser acceptance incomplete.** Two repair cycles exhausted; no third repair or automatic next goal.

## Actual journey and outcome

Actual Owner app at localhost8135, Clinic/Vet at127.0.0.1:8365, real source-backed API3355, PostgreSQL loopback127.0.0.1:59222. Owner opened its completed appointment through History, then the published result and amendment. Scoped receptionist responder used Tab+Enter to report-only: HTTP200/REPORT_RECORDED, distinct metadata, result still readable200. A separate UI REPORT_AND_RESTRICT returned200/RESTRICTION_APPLIED; SQL confirms OPEN incidents, one restriction/generation1, audit1/outbox1 and unchanged source/amendment digests.

Fresh assigned Vet route now renders truthful restricted/unavailable state, no affected text/edit/publish/amend controls. Ordinary admin sees only operational restriction metadata and cannot read medical text or apply emergency restriction (403). Scoped responder cannot read medical text (403). Unrelated assigned Vet still sees the published control result and amendment editor; unrelated result remains200 and unrestricted.

Final browser script: **7 steps PASS /3FAIL, exit1**, no page errors. These are orchestration steps, not independent test-suite case counts. Failed active-Vet/delayed-response and full Owner cache/navigation paths remain mandatory gaps. Direct HTTP denials do not substitute browser proof.

## Fixture authenticity

Dedicated project `clinical_workflow_01_b2f47d78b66d4c7db1bb821f00078652`, baseDB `clinical_workflow_01_b2f47d78b66d4c7db1bb821f00078652`, child `clinical_workflow_01_ce0561efd00442498e53bd000be6bfa3`, owner clinical_synthetic/test/PILOT_V1, CLINICAL_WORKFLOW_01 admitted +CLINICAL_SAFETY_01A, marker CLINICAL_WORKFLOW_01_SYNTHETIC. Exact host/port/database/owner/user/container label/project and synthetic profile are checked before mutations. Credentials are local synthetic-only; no production credentials or real data.

Existing accepted synthetic bootstrap creates Owner/Admin/three verified doctor identities, shifts, pet, clinic/service/slots and environment admission. A separate receptionist responder receives exactly three source-scoped incident grants, expiring4h; role does not grant medical-read. Real authenticated HTTP (25commands) performs booking hold creation, manual confirmation, doctor assignment, attestation, start, draft, PATCH save, complete, publish and amendment for affected/unrelated encounters. No direct SQL publication or restriction fake. Preflight checks actual target assignment/publication/Owner diary/real Vet route and responder metadata. Public evidence omits JWTs; private fixture/case/runtime ignored.

Target visit `b47514f4-09bb-49d6-8069-40e8d1405215`, unrelated `e7444f62-cab1-4bfb-8627-2d8e69fc40ee`. Stage infra newly created; retained prior acceptance DBs/previews not modified. Node22 source API was used; no integration/unit/migration compatibility suites rerun. Fresh-child migrations initialize only this new DB.

## Product repair and exact failures

Previous Vet mismatch was a real loader defect: workspace pre-read medical content before mounting the canonical workflow panel; restricted result404 became generic retry/error and prevented restricted UI. Minimal one-line fix skips the duplicate upfront read when clinicalWorkflow metadata exists. ClinicalWorkflowPanel remains responsible for its scoped authority/restriction/read UI. Legacy readback remains unchanged; no server rule/role/policy change.

Initial browser failed before restriction: completed appointments were in History, while harness searched Upcoming. Repair1 added exact hold selection using actual current history ordering and repaired the Vet loader. Its execution stopped at a harness startup TypeError (`expect.setTimeout` unsupported), before browser assertions. Repair2 uses expect.configure. Final run reaches real report/restriction, but three steps fail:

1. Warm Vet positive text assertion finds the same target in consultation and SharedMedicalSection (strict locator ambiguity). The genuine response hold is never established.
2. C05/C06 fails at the same positive assertion, before actual denial or late-response race. No claim that old successful data was safely released/awaited in this run.
3. B04 first foreground admission filters affected content and unrelated detail is opened. Clicking Health while already in that subtree does not establish navigation away/back; the unrelated detail remains, so the expected availability banner times out. Reopen/reconnect branches are not reached. This is not evidence that affected content reappeared.

SharedMedicalSection independently holds granted result text. Its response to known denial elsewhere was not exercised, and static source has no cross-panel invalidation hook. Record as prospective cache-containment gap, not a proved bypass. Global absence checks must remain; scoping only positive assertions is the future harness correction. No repair after cycle2.

## Responsive, keyboard, zoom and scope limits

12actual measurements across affected Owner/Clinic/Vet views at390/768/1440/2048: overflow0, Axe seriouscritical0, visible focus present. Report/restriction primary controls reached through Tab+Enter;3pxoutline. Seven final screenshots, plus one diagnostic image. The Owner after-image shows the unrelated result detail; it is not a successful restricted diary/reopen image. No modal in the incident actions. Full Owner post-navigation accessibility remains limited by B04.

Native Chrome200% investigated once through native profile default_zoom_level and chrome.settingsPrivate verification. Chrome156.0.8078.47 remained innerWidth1440/outerWidth1440/DPR1, native setting unavailable; exit1 and **ZOOM_200=NOT_VERIFIED**. No CSS zoom, transform, viewport narrowing or extension was counted as native zoom. No extra zoom system or retry.

File/OCR inventory: Owner legacy document routes disabled under verified PILOT registration; Owner OCR/review exceptions and Clinic shared DOCUMENT download active but not covered with valid linked files. No derivative lineage inferred. Workers disabled does not disable HTTP exceptions. Files/cache already seen, clipboard, screenshots/downloads cannot be remotely recalled; no purge deadline claimed.

## Changed files and verification

Production only: `apps/clinic-portal/components/veterinarian/VeterinarianVisitWorkspace.tsx` (one conditional read).
Harness: `dev/clinical-safety-01a-browser-01/` prepare/compose/runtime/run/frontend/fixture.ts/package.json/verify-fixture/browser/inspect/zoom/post-proof/.gitignore. Reports: this file, acceptance, evidence, one current-state checkpoint. Next-generated stage tsconfig includes removed; existing includes preserved.

Fixture preparation final exit0; focused browser initial exit1, repair1 startup exit1, final exit1; native zoom exit1/NOT_VERIFIED; Clinic Portal typecheck exit0; git diff --check exit0. Supporting post-restriction read-only HTTP/SQL probes exit0, not extra browser PASS. Current affected Vet RESULT/share RESULT/share AMENDMENT404, unrelated200, both Owner API projections filtered. Historical UX32PASS/integration9PASS and backend/Owner/Guest/migration evidence reused unchanged.

Independent reviewer /root/browser_01_review: PARTIAL/CHANGES REQUIRED, fixture and minimal product fix sound, browser/cache gaps remain. See [acceptance](CLINICAL-SAFETY-01A-BROWSER-01-ACCEPTANCE.md) for evidence and exit flags.

Branch agent/product-uat-01, HEAD8dc349810480d253b363a262377494caecaba3a0 unchanged, index empty. No stage/commit/push/merge/rebase/deploy/external writes/reset. New diagnostic previews remain stage-owned; old previews unaffected. No backend/migration/BookingCore/correction/release changes.

Efficiency **INEFFICIENT**: 2/2cycles consumed partly by harness errors, mandatory cache journey incomplete. One reviewer, one Docker startup/strategy, no Docker retry, no unrelated suites. Initial fixture loading needed local CommonJS package/async wrapper corrections before seeding (failed imports mutated no DB). Exact tool/token telemetry unavailable; no fabricated counts. At budget boundary work stopped at evidence/reporting; no third repair.

FULL_01A_ACCEPTANCE=PARTIAL; FILE_OCR_LINEAGE=NOT_VERIFIED; D04_2_CORRECTION=NOT_IMPLEMENTED; RESTRICTION_RELEASE=NOT_IMPLEMENTED; CLINICAL_SAFETY_APPROVAL=PENDING; PRIVACY_LEGAL_APPROVAL=PENDING; G01=BLOCKED_EXTERNAL_AUTHORITY; REAL_MEDICAL_DATA=NOT_AUTHORIZED; PRODUCTION_RELEASE=NOT_AUTHORIZED; PILOT_GO_LIVE=BLOCKED.
