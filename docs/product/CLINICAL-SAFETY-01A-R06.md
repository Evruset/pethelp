# CLINICAL-SAFETY-01A-R06 — PASS

2026-10-25. Focused synthetic transport-ordering verification. One initial pass (exit1), one repair (exit0), one independent read-only review PASS. No product-code changes. Previous R01–R05/R07 REUSED_PASS; full01A needs separate consolidated reconciliation.

## Diagnosis

Exact predecessor pending promise: `response.finished()` in `releaseAndAwait(clinicalHold)` after gate release, route-handler completion and request.response() returned200. Its shared route was still held, but no direct circular dependency exists in that wait sequence. Prior artifacts did not establish lower-level transport cause.

Initial focused reproduction on a fresh child database, with exactly one held clinical route, reproduced `WAIT_TIMEOUT old Response.finished` at E05. Route fulfilled; CDP responseReceived200; no loadingFinished for that request. Thus a second held route is not necessary to reproduce the timeout. E01–E04 only: FAIL / INCOMPLETE EVIDENCE, retained as browser-initial.json.

Application ClinicalDraft.read deliberately returns after await fetch when denied/alive invalidation is set, before response.json(). The harness incorrectly required completion of an unread discarded response without consuming a test observer branch. Repair1 drains response.clone().arrayBuffer() asynchronously, immediately returning the same original Response to the application. Response.finished then completes, and browser clone SHA-256 equals genuine upstream bytes. This supports an unread-body lifecycle explanation; no specific Chromium/Playwright internal defect is asserted. No generation-fence or stale cache defect was demonstrated by this R06. Previously repaired shared-cache behavior is reused.

## Genuine response and authoritative ordering

Exactly one eligible GET `/api/clinic/visits/3efef8e7-99a7-459f-b06c-779932986177/results` is intercepted. route.fetch obtains real authorized backend200 and full924-byte body before restriction. No medical JSON is fabricated. Byte identity SHA-256 `095d4fd99eb95def25bb79f680121d9ebca70dbf8b431943a57638491b60209b`; payload retained only in harness memory, no medical text in audit evidence. Transport framing headers are removed for fulfillment; medical bytes remain unchanged.

Restriction uses actual responder UI/API command, status200/RESTRICTION_APPLIED, then SQL confirms safety_restricted=true, generation1, restriction/audit/outbox each1, source/amendment hashes unchanged. No SQL simulates incident restriction. Independent subsequent application request receives real404; neutral denial UI and cleared editor establish client awareness. PostgreSQL commit alone is not used as client awareness.

| Seq | Actual event | Monotonic ms from run start | Restriction generation |
|---|---|---:|---:|
| 1 | E01 REAL_RESPONSE_CAPTURED | 2988.803 | 0 |
| 2 | E02 RESTRICTION_COMMITTED | 4898.318 | 1 |
| 3 | E03 CLIENT_DENIAL_PROCESSED | 5134.587 | 1 |
| 4 | E04 OLD_RESPONSE_RELEASED | 5134.974 | 1 |
| 5 | E05 OLD_RESPONSE_SETTLED | 5196.585 | 1 |
| 6 | E06 FINAL_RENDER_CHECKED | 5407.069 | 1 |

The held request's own Response.finished completes; all clinical fetch observer entries drain; both200 digests match upstream. A next-task and two-frame barrier allow the ignore-before-JSON client continuation and React render to settle. E06 checks execute after E05: target/amendment absent, zero textarea/forbidden publication controls/stale success, denial heading visible, unrelated selected shared result visible. This proves CaseB for the clinical-result ignore branch. Previously authorized bytes cannot be recalled; this is not a new unauthorized server admission, nor proof of a single live TCP stream across restriction. A second held shared response and Owner-cache race are not part of this focused run.

## Isolation, cleanup and reproduction

Own stage project and loopback Postgres, test/PILOT_V1 markers and database owner verified before mutations. Final fresh child `clinical_workflow_01_f82e5f3e6e5b464d9014c64883fdd16b`. Initial failed child retained independently. Existing fixture construction reuses synthetic identities, real HTTP booking/assignment/attestation/start/save/publish/amend/share commands, and real clock start boundary; no real medical data or retained acceptance database mutation. Fixture provenance JSON contains identities and HTTP status metadata, not clinical text or tokens.

Use Node22.22.2. Runtime/fixture/token files are stage-private and ignored. On first stage setup `node dev/clinical-safety-01a-r06/prepare.mjs`; `run.mjs init` creates a fresh empty child and applies existing migrations. Start `run.mjs api`, wait for listening3358; run `run.mjs fixture`; start `frontend.mjs portal` on8368; then `node dev/clinical-safety-01a-r06/browser.mjs <attempt>`. Before another mutating attempt stop only the stage API, run init again, restart API and construct a new fixture. Do not rerun against the already restricted fixture. Existing runtime prepare refuses replacement. No Owner frontend is needed.

Routes released in finally and awaited; contexts/browser close; browser exits naturally0. Read-only pg_stat_activity check finds no open transaction in final child. Owned API and preview stopped after verification; historical previews preserved. Bounded route.fetch/body/response/gate waits; security proof uses events and render predicates, not arbitrary sleeps.

## Checks and review

| Check | Result |
|---|---|
| Initial focused browser | exit1, E05 timeout, retained failure |
| Repair1 focused browser | exit0, E01–E06 complete |
| Node22 migration/fixture | exit0 for each attempt |
| Initial environment launch under Node18 | migration/API exit1, incompatible tracingChannel dependency; Node22 resolved |
| Browser syntax | exit0 |
| git diff --check | exit0 |
| Independent reviewer | PASS, no veto; evidence review without independent rerun |
| Component tests / TypeScript | not rerun; no product changes |

[Raw final evidence](evidence/CLINICAL-SAFETY-01A-R06/browser-repair1.json), [terminal/transactions](evidence/CLINICAL-SAFETY-01A-R06/terminal-final.json), [independent review](evidence/CLINICAL-SAFETY-01A-R06/independent-review.md). R06.1–R06.7 PASS. Reviewer explicitly confirms E06 after actual held-request completion, rather than route fulfillment alone.

## Git and limits

Branch agent/product-uat-01; HEAD8dc349810480d253b363a262377494caecaba3a0; index unchanged. No staging/commit/push/merge/deploy/Jira/Confluence writes. Dirty source and old evidence preserved; stage-generated Next includes removed and generated route reference returned to predecessor preview. New dev stage, evidence, two R06 reports, one current-state checkpoint only. Next preview generated cache is test output.

C3/R3 complex continuation; root sole writer, one read-only reviewer; targeted source discovery only, no repo map/RAG/general browser campaign. One repair of maximum two. No successful test rerun, no broad tests. Efficiency ACCEPTABLE for bounded causal diagnosis, with avoidable Node18 startup and polling overhead; command budget exceeded for lifecycle reproduction, two fresh fixtures, cleanup and required evidence. Exact model/token usage and cumulative tool counts unavailable; not fabricated.

FILE_OCR_LINEAGE=NOT_VERIFIED; ZOOM_200=NOT_VERIFIED; G01=BLOCKED_EXTERNAL_AUTHORITY; CLINICAL_SAFETY_APPROVAL=PENDING; PRIVACY_LEGAL_APPROVAL=PENDING; REAL_MEDICAL_DATA=NOT_AUTHORIZED; PRODUCTION_RELEASE=NOT_AUTHORIZED; PILOT_GO_LIVE=BLOCKED. D04.2 correction/restriction release outside scope; no full D04.2, full01A or real Pilot acceptance claim.
