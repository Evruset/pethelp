# CLINICAL-SAFETY-IMPLEMENTATION-01A — PARTIAL checkpoint

**PARTIAL / IMPLEMENTED_NOT_VERIFIED as a complete slice. NOT_AUTHORIZED_FOR_RELEASE.** The two focused PostgreSQL/HTTP scenarios pass, but mandatory acceptance is incomplete and independent review has unresolved HIGH/MEDIUM findings. Two repair cycles consumed; stop further implementation under this goal. No production or real-patient readiness claim.

## Implemented behavior

OPEN incidents bind immutably to source visit/clinic/location. REPORT returns REPORT_RECORDED and does not apply a restriction. REPORT_AND_RESTRICT, or RESTRICT against an existing incident/version, returns RESTRICTION_APPLIED and increments the source restriction generation. Restriction has no TTL or release path. Immutable clinical text, authorship and provenance remain unchanged. An IN_PROGRESS encounter stays IN_PROGRESS and its clinical actions are frozen.

Three capabilities extend the existing evaluator: clinical.incident.report, clinical.incident.restrict, clinical.incident.read-metadata. They require a current exact source grant, current active/unrevoked membership, matching current granted role and JWT role, exact clinic/location and expiry. Admin role alone grants neither incident authority nor clinical reading. Commands require dedicated synthetic environment markers and the existing isolated workflow gate. Current authority is evaluated before idempotency replay. Semantic fingerprint, response, audit and outbox are committed together; exhaustive event/race proof remains incomplete.

A shared persisted visit lock/gate protects target and legacy result paths, including content-bearing replay; Owner diary admits a locked set of visit IDs and filters both summary and clinicalEntries projections. Sharing RESULT/AMENDMENT references and reads check the source root. Feature flags do not disable persisted result/diary restrictions. Unknown file/OCR lineage is not invented and unrelated file access is not disabled.

## Actual changes

New migration 1719820000000, clinical-incident controller/service, clinical-restriction helper and focused integration test. Modified capability/evaluator, booking-core module, clinical-result/workflow services, owner-pet service and appointment-medical-sharing service. New dev/clinical-safety-01a source harness; private manifests ignored. New Clinic incident BFF and ClinicalIncidentPanel; ClinicalWorkflowPanel restricted state and foreground refresh; Owner PetDiaryScreen refresh/cache behavior and pet-api availability flag. OpenAPI regenerated. Separate documentation/evidence added; historical D04.2 documents are untouched.

## UI and cache status

Clinic/Vet UI contains separate “Только сообщить” and “Сообщить и ограничить доступ” actions, metadata-only responses, and a restricted state without clinical editing/terminal controls. Owner shows a neutral unavailable-record message. Newly loaded/foreground/reconnected views request authoritative state; known direct-result read denial clears editor content. Query staleTime/gcTime are zero, and clinical data is hidden during revalidation.

**UI NOT_VERIFIED.** Owner component tests fail: native/test window exists without addEventListener; parser equality expectations also need reconciliation for the added flag. TypeScript passes do not resolve these failures. Real Chrome, keyboard/Axe, 390/768/1440/2048 screenshots and full cache exercise were not run. No new preview URLs or screenshot gallery. Already displayed/downloaded bytes cannot be recalled; admitted in-flight bytes may still arrive. No polling SLA, notification, or cache-erasure claim.

## Review and unresolved defects

One independent read-only security review completed. HIGH: sharing revoke acquires share then clinical root, whereas clinicList acquires roots then share; a queued restriction can form a three-way deadlock. MEDIUM: eligible LIMIT 201 precedes restriction filtering, so restricted entries can starve unrelated available entries. No direct backend disclosure bypass was found in the reviewed paths; this is not full security PASS. UI additions were not independently reviewed.

Backend focused units: 46 PASS / 1 FAIL (mock returns safety_restricted but lacks new SQL restricted projection; rejection assertion resolves). Owner: 5 PASS / 8 FAIL. These are retained failures, not waived. Deterministic restrict/read/publish/share/handoff races, full stale-authority/guest matrix, exact-once event counts, legacy restriction HTTP and file/OCR lineage remain unverified. Backend/portal/Owner type checks pass; no UI acceptance inferred.

## Verification and environment

Dedicated container `clinical_workflow_01_7cabb087c0024ba296a5fabb13fc318f-postgres-1`, host 127.0.0.1:57121, owner clinical_synthetic, test environment. The workflow DB prefix is deliberately retained to satisfy the existing gate; all manifests, child DBs and task artifacts are new for 01A. No prior fixture database was reused. Empty forward migration succeeded; populated legacy upgrade preserved source snapshots, result/amendment/diary/audit/outbox, repeated up and checksum verification PASS across 78 migrations. No migration grants admission automatically. Migration down intentionally refuses destructive rollback.

Reproduce using Node 22.22.2: `node dev/clinical-safety-01a/run.mjs integration` or `compatibility`; each creates a new child DB after exact container, binding, live DB/user/owner checks. Initial failures remain described in acceptance; final logs are in evidence. No running 01A HTTP preview was created; previous previews were not stopped or reconfigured.

## Delivery limits and next bounded goal

Evidence: [acceptance](CLINICAL-SAFETY-IMPLEMENTATION-01A-ACCEPTANCE.md), [authorization](CLINICAL-SAFETY-IMPLEMENTATION-01A-AUTHORIZATION.md), [API](CLINICAL-SAFETY-IMPLEMENTATION-01A-API.md), [logs/index](evidence/CLINICAL-SAFETY-IMPLEMENTATION-01A/index.md).

Next: CLINICAL-SAFETY-01A-REPAIR-AND-VERIFY, bounded to lock order/catalog pagination, native foreground guards/parser compatibility, unit assertions, deterministic races and remaining acceptance/browser checks. Do not proceed to 01B correction/release while 01A remains PARTIAL. Clinical approval remains BLOCKED_CLINICAL_APPROVAL and G01 BLOCKED_EXTERNAL_AUTHORITY independently.

Efficiency: ACCEPTABLE — reused existing source harness in a new container, one reviewer, no repeat broad discovery. Two repair cycles: required grant expiry; then independent fixture doctors to avoid legitimate planned-overlap rejection. Initial controller write used the wrong working directory and was corrected before valid build. No third repair cycle; unresolved findings are checkpointed explicitly.
