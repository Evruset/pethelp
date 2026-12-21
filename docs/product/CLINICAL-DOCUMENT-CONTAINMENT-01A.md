# CLINICAL-DOCUMENT-CONTAINMENT-01A — PASS

2026-10-26 · Bounded synthetic independent document-root/direct-access slice only.16focused Jest tests PASS, natural exit0, four controlled PostgreSQL interleavings. Zero repair cycles. [Acceptance](CLINICAL-DOCUMENT-CONTAINMENT-01A-ACCEPTANCE.md). No end-to-end document confidentiality, clinical inheritance, full01A/LEVEL2 or Pilot acceptance.

## Source reconciliation and implementation

Stable identity is `pet_schema.pet_documents.id`; existing supported legacy upload persists genuine bytes, immutable byte-version hash and owner/pet identity. No clinical-source identifier was added or synthesized. Normal Clinic direct admission is a transaction under current membership/capability/location/ACTIVE consent; clinical source roots were already admitted before share locks. Metadata/download now additionally acquire the document root before any share lock.

Migration **1719830000000_add_document_restriction.js** is additive/forward-only. It adds to pet_documents: safety_restricted, restriction_generation, restriction_version, restricted_at. Initial values false/0/0/NULL preserve unrestricted historical rows. CHECK and monotonic trigger reject release/regression; timestamp of first restriction is retained. The existing document row is the stable root lease, not a separately missing/lazily created row. Current effective deny is flag OR retained independent document restriction evidence; no feature flag gates persisted denial. The approved complete future OR with clinical-source restriction remains NOT_IMPLEMENTED because no association was authorized.

New `medical_schema.document_restrictions` stores append-only operation/document/actor/grant/scope/reason/fingerprint/idempotency/correlation/old-new-generation/version/time evidence, unique per document/generation and actor/document/key. DB triggers deny UPDATE/DELETE/TRUNCATE. Multiple accepted operations increment generation and remain present; nothing cancels an earlier restriction. Existing document source fields, ownership, bytes/storage/hash/version/authorship, clinical sources, OCR and grants are not changed by restriction. Audit/outbox are inserted atomically with root/evidence/idempotency. No filename, text, OCR or bytes enter generic event payloads.

`document_restriction_environment` and per-document `document_restriction_capability_grants` are synthetic admission records. The capability evaluator distinguishes `medical.document.restrict` and `medical.document.read-restriction-metadata`; report-only is not implemented. Existing `medical.shared-data.read` remains separate. No role-wide capability mapping was added. Grant checks bind actor/current role/membership, exact document/owner/pet, clinic/location, active/expiry/current scope and SYNTHETIC_FIXTURE source. Applying restriction does not confer content access.

## API and admission boundary

New GET/POST `/v1/clinic/:clinicId/locations/:locationId/documents/:documentId/restriction`:

- GET returns only documentId/restricted/generation/version to a current scoped metadata grant.
- POST accepts only RESTRICT, expectedGeneration and SUSPECTED_DOCUMENT_DISCLOSURE; If-Match is expected root version, plus UUID idempotency/correlation headers. It returns metadata-only documentId/operationId/outcome/restricted/generation/version. No release endpoint.
- Current authority is checked before same-key replay. Same scope/key/payload returns original safe outcome without a second effect; changed payload or stale generation/version409. Scope is actor+document; clinic/location are fingerprinted. Additional current-generation operations retain all active evidence.
- Commands/readback additionally require NODE_ENV=test, PILOT_V1, explicit DOCUMENT_CONTAINMENT_01A flag, exact configured loopback endpoint/port/database, clinical_synthetic actor+DB owner, allowed fresh synthetic database-name pattern, DB admission marker/readiness and exact current DB match. Harness independently verifies real container label/ownership, binding and database identity before mutation. Runtime SQL checks are not claimed to inspect Docker labels. Outside the admitted synthetic environment no new restriction capability is activated; production roles remain undecided.

Existing Clinic DOCUMENT metadata `/v1/clinic/appointments/:appointmentId/medical-shares/resources/DOCUMENT/:id` and its `/download` now call authoritative document admission. Restricted direct requests404 with existing concealment code, no filename/MIME/resource URL/storage/hash/bytes or Content-Disposition. Current owner/pet/document/deletion/type checks and ACTIVE share/current membership still apply. Direct bytes legitimately admitted before restriction can be in flight; no remote recall.

## Lock ordering

Direct path: current membership/capability → existing ordered clinical SHARE roots → document row SHARE → share row SHARE → metadata/storage admission. Command: synthetic grant/member SHARE → document row UPDATE → idempotency/evidence/audit/outbox. It does not acquire clinical roots or share rows. Deferred sharing/list/revoke paths receive no late document lock, avoiding share→document inversion. File open/authorization occurs in bounded admission transaction; the transaction commits before StreamableFile delivery and is not held for full streaming. No source similarity/provenance feature introduced.

D13/D14 pause after actual root lock acquisition and observe competing pg_stat_activity Lock waits before release. Read-first admits a legitimate200, then restriction200, then new read404. Restrict-first returns200 and competing read404. Both orders independently exercised for metadata and real byte download admission. Poll delay alone is not race proof. [Four lock receipts and HTTP/SQL](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/cases.json).

## Genuine synthetic fixture and migration preservation

Fresh populated child **clinical_workflow_01_2e84723b0bfc44f7acd8ad1ce130cbd6**, loopback49565/internal5432, owner clinical_synthetic, exact markers/container verified. A separate empty child **clinical_workflow_01_aafe20a7b8df4bfb902e7a7a8969f4c6** is also retained. Schema-only initialization reads a retained predecessor schema; no existing acceptance DB is mutated/reset. Existing clinical fixture construction is reused solely for normal appointment/consent context, not a clinical-source association or rerun of accepted suites. Seven independent PDF documents were created through actual supported legacy multipart HTTP upload201 in a short-lived LEGACY_COMPAT app; verification uses PILOT_V1. No OCR/provider invocation or new upload feature.

The new migration's actual `up` SQL executed transactionally on empty and populated predecessor schemas. Old field/value hashes for documents, byte versions, grants and clinical sources match before/after after excluding only added root columns. Prior migration files/checksums are preserved. This is focused new-migration compatibility, not a claimed full clean migration-chain replay. [Migration evidence](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/migration.json), [real byte provenance](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/file-provenance.json).

Tests verify root generation0→1→2, two retained operations, one audit/outbox each, replay returning original metadata, stale/changed-payload409, lost-authority replay403, concurrent same-key retry exactly one effect, direct404 and physical uploaded/downloaded SHA-256 equality. Unknown-outcome recovery is supported by readback and idempotent retry; no literal dropped-response transport was injected. Unrelated document remains accessible. Inactive membership/revoked consent still deny; reissued consent cannot override restricted direct admission. Admin/responder medical reads403, expired grants403, NODE_ENV production command404. Flags off do not bypass persisted root. Source/byte-version/grant/clinical hashes remain unchanged by root commands. The later deliberate revoke/regrant test is separate from immutable-by-restriction assertions.

## Verification and independent review

| Check | Actual result |
|---|---|
| Affected backend build | Node22 tsc -p tsconfig.build.json, exit0 |
| Supported fixture/file construction | Exit0 each,25canonical context commands +7genuine uploads, not test counts |
| New migration compatibility | Exit0, empty+populated predecessor schemas; old fields/hash preservation |
| Focused integration |16/16Jest PASS, exit0, no forceExit, no open-handle warning |
| Controlled races |4interleavings inside the16cases, not additional Jest tests |
| OpenAPI parity | Runtime-generated GET/POST schemas and actual200 required field keys match; [snippet](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/openapi.json) |
| Cleanup SQL | Exit0; no remaining sessions on test database after app close |
| git diff --check | Exit0 |
| Independent security review | PASS, no veto; read-only review, not independent runtime rerun |

[Terminal](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/terminal-test.json), [test log](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/tests-initial.log), [checks](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/checks.json), [review](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/independent-review.md), [final SQL/session readback](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/final-readback.json). No browser/full-sharing/Owner/OCR runtime campaign or redundant green-suite rerun. D10 current membership/revoked grant controls focus metadata; direct downloads use same unchanged normal authority and are independently exercised for before/restricted/races. No broader untested authority matrix claimed.

## Explicit deferred disclosure — 01B

**Not protected by this01A slice:** Owner DOCUMENT catalogue labels/references; Clinic DOCUMENT catalogue refs; sharing create/revoke/replay DTO references; Owner diary DOCUMENT names/URLs; OCR result/candidate/review/history; OCR enqueue/retry/provider completion; client caches. These routes may still disclose restricted document metadata/content. Existing independent-document baseline is not their restriction acceptance. Any diagnostic DB with restricted documents remains synthetic-only.

Clinical-document source association/inherited denial, worker late completion policy, document release/restoration, correction, notifications, production authority and UI remain unimplemented/pending. No includeRestricted content route or automatic TTL release. Full document containment/01A LEVEL2 remain PARTIAL, clinical/privacy approvals PENDING, G01 BLOCKED_EXTERNAL_AUTHORITY, real data/production release NOT_AUTHORIZED, Pilot BLOCKED.

## Changed files and repository discipline

Production: migration171983; `backend/src/booking-core/document-restriction.ts`, `document-restriction.service.ts`, `document-restriction.controller.ts`; bounded additions to `appointment-medical-sharing.service.ts`, `booking-core.module.ts`, `backend/src/auth/capability.ts`, `capability-evaluator.service.ts`. Verification: new `backend/test/document-restriction.integration-spec.ts`, `dev/clinical-document-containment-01a/`, evidence. Documentation: this report, acceptance and one current-state checkpoint. Existing rev1/FileOCR/consolidated reports unchanged.

Branch agent/product-uat-01 / HEAD8dc349810480d253b363a262377494caecaba3a0 and index preserved; prior dirty work retained. No staging/commit/push/merge/rebase/deployment/Jira/Confluence. Owned temporary context API stopped; other previews/DBs/evidence retained. Independent reviewer is read-only; root sole writer. Adaptive-orchestrator C3/R3 focused continuation, no repo map/RAG/general audit; efficiency **EFFICIENT** for first-pass green bounded implementation, zero repairs, no repeated successful tests. Exact token/tool counts not invented.
