# CLINICAL-SAFETY-01A-INTEGRATION-01

2026-10-23. **PASS — focused sharing/legacy integration scope.** Full01A remains PARTIAL.

## Reconciliation and repairs

F01=TEST_FIXTURE_DEFECT: direct amendment SQL violated the deferred amendment/diary coherence invariant before restriction assertions. Replaced it with203canonical authorized HTTP amendment commands on a real assigned/started/completed/published target encounter, plus an unrelated published encounter/amendment. Exactly203matching diary projections are checked. Constraints/triggers remain enabled; no SQL orphan insertion or historical migration edit.

F02=TEST_CONTRACT_DEFECT: revoke requires an empty JSON object; absent body returned400 before service admission. Requests now send `{}`, with real Owner credentials, expected version, idempotency/correlation headers. SQL trace confirms root SHARE admission before share-row UPDATE; persistent REVOKED/version2, content denial, unrelated availability and exactly-one share/audit/outbox event are asserted.

HARNESS_LIFECYCLE_DEFECT: old observer waits could leave deadline timers alive. Signals now have explicit deadlines/disposal and transaction barriers release in finally. Pending tasks are awaited, one loopback ephemeral HTTP server is explicitly owned, app/pools close in finally. A separately connected runner checks the child DB has zero sessions after Jest exits naturally. No forceExit. Cycle1 exposed one further TEST_FIXTURE_DEFECT: membership active=false must include revoked_at under the existing CHECK. Cycle2 fixes both fields and restores both coherently.

PRODUCTION_DEFECT: none reproducibly demonstrated; no production code changed. Unverified browser/file/OCR paths remain NOT_YET_VERIFIED, outside this goal.

## Proven behavior

The current catalog contract has a200-resource output cap,201-row sentinel and resourcesTruncated, not a cursor-based page API. The valid fixture has206clinical resources. Before restriction,200return/truncated=true. An intentionally unfiltered SQL control has203restricted amendments before RESULT in sort order and excludes the unrelated result at LIMIT201. After restriction, repeated HTTP catalogs return exactly the two unrelated references with truncated=false; both clinic listing and actual RESULT/AMENDMENT content reads agree. Independent amendment grant is separate from its source-result grant. Restricted references/snippets are absent, unrelated content remains available.

Ten controlled interleavings: RESULT, independent AMENDMENT, clinic LIST and Owner CATALOG in both read-first/restrict-first orders (eight); list/restrict/revoke and competing revoke/restrict/stale revoke (two). Barriers hold actual root locks inside real transactions; pg_stat_activity and pg_blocking_pids show blocking before release. Reads admitted first may complete under their root SHARE lock; restriction-first admission returns404 for content and filters lists. All later affected reads deny, unrelated reads succeed. Both successful revoke and restriction persist without deadlock. Competing revoke returns409; replay/current-state filtering and event counts prevent false duplicate effects.

Legacy fixtures preserve original policy, IDs, author/publication evidence and null started_at. Legacy amendments use the supported authenticated operation in the legitimate workflow-off profile, without fictitious assignment/proof. Existing-token membership deactivation/downgrade and incident grant deactivation deny current access; Owner consent revoke denies affected content while unrelated consent remains valid. Restriction remains effective with target workflow flag off. Old amendment replay returns404; share replay returns only current permitted references (empty for the independent restricted amendment), with no new grant event.

Whole-row SQL digests of results, amendments and diary rows before/after ensure immutable source provenance remains unchanged. Evidence includes fixture IDs, actors/roles, grant/capability IDs, incident/generation, HTTP classifications, blocker PIDs, command/event counts and integrity hashes, without clinical text in general evidence.

## Files

- `backend/test/clinical-incident.integration-spec.ts`
- `dev/clinical-safety-01a-integration-01/prepare.mjs`
- `dev/clinical-safety-01a-integration-01/run.mjs`
- `dev/clinical-safety-01a-integration-01/compose.yml`
- `dev/clinical-safety-01a-integration-01/.gitignore`
- This report, acceptance, evidence directory, one `docs/ai/current-state.md` checkpoint.

No UI/backend production/BookingCore/migration/policy changes. The eight unchanged historical tests, including prior diary/publish races and browser-fixture export, are filtered out, not rerun and not counted as new PASS. Historical UI32/backend47/Owner14/Guest16/migration evidence retained unchanged.

## Execution, environment and preservation

Cycle1:8PASS1FAIL, exit1, membership fixture CHECK failure; hook/terminal cleanup already clean. Cycle2/final: **9PASS,8excluded historical cases,0FAIL, exit0**,26.894s Jest /27.756s child process. One independent read-only security reviewer PASS. Existing pg8 deprecation for concurrent queries on one client remains nonblocking; no hanging-handle/afterAll timeout warning. No forceExit, pending tasks/requests/transactions0, HTTP stopped, pool ended, remaining sessions0. See [acceptance](CLINICAL-SAFETY-01A-INTEGRATION-01-ACCEPTANCE.md).

One new dedicated Docker project `clinical_workflow_01_018ce2c0eeae459a9eae8984003de143`, loopback127.0.0.1:59747/server5432, owner/user clinical_synthetic, test profile PILOT_V1, marker CLINICAL_WORKFLOW_01_SYNTHETIC, local-only synthetic credentials. Docker available on first check; one startup, no retry/prune/reset. Manifest URL, exact endpoint binding, container label/project, database/user/owner are checked before mutation. Fresh child ownership is verified before migration; the app verifies empty synthetic fixture and environment markers before insertion.

Cycle1 retained child `clinical_workflow_01_584243351b2b4811a0226fb1595955b5`; final retained child `clinical_workflow_01_04e38ddc664b492099bfcedf05351255`. Prior acceptance DBs and previews were not mutated, reset, stopped or reused for data writes. New server closes after tests; no new browser environment. Runtime URL is ignored/local600; no secrets/tokens exported in evidence.

Branch agent/product-uat-01; HEAD8dc349810480d253b363a262377494caecaba3a0 unchanged; index empty; dirty work preserved. No stage/commit/push/merge/rebase/deploy or external writes.

## Budget and remaining gates

Two bounded cycles used; no third. Efficiency **ACCEPTABLE**: known-file continuation, one reviewer, one Docker strategy/startup, two focused suite executions, no unaffected/full/UI suite reruns. Extra cycle addressed demonstrated membership-fixture and lifecycle findings. Exact token usage/tool-call telemetry not supplied; no fabricated counts. Discovery stayed on named reports, selected test/service/contracts, coherence migration and lifecycle dependencies; no repo map/RAG.

No unresolved integration-scope blocker. FULL_01A_ACCEPTANCE=PARTIAL; BROWSER_ACCEPTANCE=PENDING; FILE_OCR_LINEAGE=NOT_VERIFIED; D04_2_CORRECTION=NOT_IMPLEMENTED; RESTRICTION_RELEASE=NOT_IMPLEMENTED; CLINICAL_SAFETY_APPROVAL=PENDING; PRIVACY_LEGAL_APPROVAL=PENDING; G01=BLOCKED_EXTERNAL_AUTHORITY; REAL_MEDICAL_DATA=NOT_AUTHORIZED; PRODUCTION_RELEASE=NOT_AUTHORIZED; PILOT_GO_LIVE=BLOCKED.
