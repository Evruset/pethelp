# CLINICAL-DOCUMENT-CONTAINMENT-01A — acceptance PASS

2026-10-26 · **PASS for independent root and direct Clinic metadata/download only.** [Report](CLINICAL-DOCUMENT-CONTAINMENT-01A.md).16Jest tests exit0; actual cases sometimes cover grouped D identifiers. Four controlled interleavings are nested coverage, not four extra tests.

| Required case | Result / exact proof |
|---|---|
| D01 | PASS — real scoped HTTP restriction200 and safe GET metadata200 |
| D02 | PASS — generation/version1 then2; both restriction operations retained |
| D03 | PASS — each operation has exactly one audit/outbox effect, atomic replay/CAS |
| D04 | PASS — original document fields/byte versions/grants/clinical source unchanged; physical/upload/download SHA-256 matches |
| D05 | PASS — valid existing grant metadata200 before restriction |
| D06 | PASS — restricted metadata404 without private filename/hash |
| D07 | PASS — genuine byte download200/hash/length before restriction |
| D08 | PASS — restricted download404, no Content-Disposition or file bytes |
| D09 | PASS — unrelated document metadata200 and byte hash retained |
| D10 | PASS bounded — inactive membership404, revoked grant404, reissued grant cannot override target404; unrelated regrant200 |
| D11 | PASS bounded — admin/responder content403; no default admin/vet restriction grant; expired grant403; non-test command404 |
| D12 | PASS — same-key replay original safe outcome, changed payload409, stale generation409, revoked-authority replay403, concurrent same-key effect1; no literal socket-drop injection |
| D13 | PASS — metadata read-first and restrict-first with actual controlled root locks/observed PostgreSQL waits; future admission404 |
| D14 | PASS — download-admission both lock orders, real bytes/read-first200, restriction-first404, future admission404; no full-stream DB transaction |
| D15 | PASS — actual new migration up on empty/populated predecessor schema; original document/byte/grant/clinical hashes equal; no full migration-chain rerun |
| D16 | PASS — command/workflow flags off still deny restricted direct metadata/download; unrelated metadata200 |

Evidence: [named cases/HTTP/SQL/races](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/cases.json), [Jest log](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/tests-initial.log), [natural terminal0](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/terminal-test.json), [migration](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/migration.json), [supported uploads](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/file-provenance.json), [runtime OpenAPI parity](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/openapi.json), [review](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01A/independent-review.md).

## Exit flags

| Gate | Verdict |
|---|---|
| DOCUMENT_RESTRICTION_ROOT / ATOMIC_RESTRICTION_COMMAND | PASS |
| SYNTHETIC_SCOPED_AUTHORITY / RESTRICTION_GENERATION | PASS |
| AUDIT_OUTBOX_EXACTLY_ONCE / IDEMPOTENCY_CAS | PASS |
| DIRECT_DOCUMENT_METADATA_DENY / DIRECT_DOCUMENT_DOWNLOAD_DENY | PASS |
| DIRECT_ADMISSION_RACES / UNRELATED_DOCUMENTS_PRESERVED | PASS |
| IMMUTABLE_DOCUMENT_PROVENANCE / MIGRATION_COMPATIBILITY | PASS |
| FOCUSED_TESTS / INDEPENDENT_SECURITY_REVIEW | PASS |
| DOCUMENT_CATALOGUE_CLOSURE / DOCUMENT_DIARY_CLOSURE / DOCUMENT_OCR_DESCENDANT_CLOSURE | NOT_IMPLEMENTED |
| CLINICAL_DOCUMENT_SOURCE_ASSOCIATION | NOT_IMPLEMENTED |
| WORKER_LATE_COMPLETION_POLICY | PENDING |
| DOCUMENT_RELEASE | NOT_IMPLEMENTED |
| FULL_DOCUMENT_CONTAINMENT / FULL_01A_LEVEL2 | PARTIAL |
| CLINICAL_SAFETY_APPROVAL / PRIVACY_LEGAL_APPROVAL | PENDING |
| G01 | BLOCKED_EXTERNAL_AUTHORITY |
| REAL_MEDICAL_DATA / PRODUCTION_RELEASE | NOT_AUTHORIZED |
| PILOT_GO_LIVE | BLOCKED |

## Reproduction/exits and bounds

Node22.22.2, repository root. Stage prepare verifies exact retained container identity and creates a fresh predecessor-schema child only; it refuses existing stage runtime replacement. `run.mjs api` provides owned context API; `run.mjs fixture` and `run.mjs files` each exit0, real supported legacy upload only/no OCR. `migrate.mjs` executes the new migration transactionally on owned populated and separate empty predecessor-schema children, exit0. Stop only owned context API before `run.mjs test`; that runs only `test/document-restriction.integration-spec.ts`,16PASS/natural0/detectOpenHandles/no forceExit. Backend build uses `node node_modules/typescript/bin/tsc -p tsconfig.build.json`, exit0. Runtime OpenAPI snippet generated/asserted by focused suite. Cleanup readback exits0 with no other DB sessions; git diff --check0.

Do not rerun the stateful suite on its retained restricted fixture or reset retained databases: separately authorized new runs require fresh verified child context and fixtures. Migration file source/checksums remain forward-only; schema bootstrap is not evidence for full migration-chain compatibility. Current command admission is test/PILOT/explicit feature/config/DB marker/current scoped synthetic grant only, distinct from always-enforced persisted read restriction. No production employee policy approved. Test output stores only IDs/statuses/hashes and safe operation metadata, not filename/text/file bytes.

Independent reviewer /root/document01a_security PASS/no veto; read-only evidence review, no independent execution. Zero repair cycles. All catalogue/diary/sharing-DTO/OCR/client/inheritance disclosure remains deferred and must be closed separately in01B before any wider confidentiality acceptance. No real medical data, external provider, browser, notification, correction/release, staging/commit/push/deploy/external writes.
