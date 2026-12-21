# CLINICAL-DOCUMENT-CONTAINMENT-01B1 — PASS

2026-10-26. Bounded synthetic backend implementation, PO01–PO07 retained. Adaptive-orchestrator workflow; root sole writer and one independent read-only reviewer. No new medical-read authority.

## Delivered disclosure contract

Owner sharing catalogue/current views and Clinic active catalogue omit restricted DOCUMENT references and all attached labels/filenames/metadata/URLs. Existing ACTIVE grants remain historical facts and do not override document restriction. New restricted selection returns404 without a new grant. Create replay returns original command identity with currently filtered resources; changed payload remains409. Revoke and revoke replay return safe current projections and preserve single event/outbox effects. Owner diary removes restricted DOCUMENT entries before pagination/counting. Unrelated DOCUMENT, RESULT and AMENDMENT content remains available.

The canonical DOC01A root is reused: persisted safety_restricted OR immutable restriction evidence. Filtering is applied in SQL before LIMIT/counts. No migration or second restriction model. Future clinical-parent operand remains deferred until a trustworthy persisted association exists.

## Concurrency and response contract

Affected operations use local REPEATABLE READ transactions. Clinical/ordinary authority is checked anew on a whole-transaction retry. Only DOCUMENT IDs actually emitted/created receive one sorted, deduplicated FOR SHARE batch, before any share row lock. No all-pet document leases or arbitrary capacity ceiling. Snapshot invalidation raises40001 and repeats the entire operation, at most3 attempts. Create alone additionally retries the exact owner/idempotency-key unique constraint23505 after a concurrent advisory wait. Exhaustion returns503 {code: DOCUMENT_ADMISSION_RETRY}, with no partial response. Counts describe the coherent transaction snapshot; earlier admitted responses can finish before a waiting restriction, and already delivered data cannot be recalled.

Existing success DTOs unchanged. Swagger503 declared for Owner sharing GET/POST, revoke POST, Clinic sharing GET and Owner diary GET (both controller variants). Runtime OpenAPI verifies five paths and previous successful schema parity. Direct metadata/download and clinicAuthority code remain unchanged; SC18 reuses DOC01A proof.

## Changed files

- backend/src/booking-core/document-restriction.ts — canonical SQL predicate, batched leases, bounded local transaction helper.
- backend/src/booking-core/appointment-medical-sharing.service.ts — eligible/ref filtering, current/replay/create/revoke/catalogue admission.
- backend/src/auth/owner-pet.service.ts — document diary filter/count/page and output leases.
- backend/src/booking-core/appointment-medical-sharing.controller.ts; backend/src/auth/owner-pet-mvp.controller.ts; backend/src/auth/owner-pet.controller.ts —503 schema declarations.
- backend/src/auth/owner-pet-v50.service.spec.ts — affected transaction query fake and current query argument expectation.
- backend/test/document-sharing-containment.integration-spec.ts — focused genuine HTTP/PostgreSQL scenarios.
- dev/clinical-document-containment-01b1/{.gitignore,package.json,runtime.mjs,prepare.mjs,fixture.ts,files.ts,run.mjs,supplement.ts} — guarded stage reusing existing harness.
- This report, acceptance, evidence directory and one current-state append.

## Verification and preservation

17 integration tests PASS, natural exit0, no forceExit. Twelve controlled concurrency receipts and seven real40001 retries: both catalogue/diary and revoke orderings, restrict-first create/replay, snapshot invalidation, same-key advisory race with one effect. Evidence includes pg lock wait receipts and HTTP body hashes.

210 supported synthetic PDF uploads;202 restricted documents occupy the unsafe first201 candidates;8 eligible unrelated documents remain visible. Supplement independently proves diary total13 and exact offset0/1 entries/nextOffset. Unrestricted document direct200 then sole consent revoked: Clinic catalogue absent/direct404, Owner eligible, root still unrestricted, other grants unchanged.

Affected units initially40PASS/1FAIL; repair1 fixes stale transaction mock and reruns only failing case:1PASS/exit0. Other40 results reused, no invented fresh41-test run. Initial backend build0; Swagger completion exposed missing import (build2, supplement compile1); repair2 import fix yields build0 and supplement0. No more repairs. OpenAPI PASS; independent security review PASS. No full suite/browser/OCR campaign. Efficiency ACCEPTABLE, with avoidable mock/import errors.

SC16 verifies source fields, authorship, byte versions, clinical hashes, original grant history and actual file byte hashes before deliberate supplementary consent operation. That operation is explicitly a test mutation, not claimed unchanged. Fresh schema-only child DB uses retained synthetic schema, no source data copied or migrations run. Private tokens/bytes/runtime manifests ignored. Own ephemeral API closed; retained DBs/previews preserved. Git branch/HEAD/index and prior dirty statuses/migration hashes verified in git-after.json; no staging/commit/push/merge/deploy/external writes.

## Remaining gates

DOCUMENT_OCR_DESCENDANT_CLOSURE=NOT_IMPLEMENTED; DOCUMENT_OCR_WORKER_COMPLETION=PENDING_POLICY; DOCUMENT_CLIENT_CACHE_CLOSURE=NOT_IMPLEMENTED; CLINICAL_DOCUMENT_INHERITANCE=NOT_IMPLEMENTED; DOCUMENT_RELEASE=NOT_IMPLEMENTED. OCR results/candidates/review history and client copies are outside this slice.

FULL_DOCUMENT_CONTAINMENT=PARTIAL; FULL_01A_LEVEL2=PARTIAL; CLINICAL_SAFETY_APPROVAL=PENDING; PRIVACY_LEGAL_APPROVAL=PENDING; G01=BLOCKED_EXTERNAL_AUTHORITY; REAL_MEDICAL_DATA=NOT_AUTHORIZED; PRODUCTION_RELEASE=NOT_AUTHORIZED; PILOT_GO_LIVE=BLOCKED. No complete DOC01B or LEVEL2 acceptance.

See [acceptance](CLINICAL-DOCUMENT-CONTAINMENT-01B1-ACCEPTANCE.md) and [evidence](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01B1/checks.json).
