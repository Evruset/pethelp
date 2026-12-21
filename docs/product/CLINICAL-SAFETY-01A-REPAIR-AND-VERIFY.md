# CLINICAL-SAFETY-01A-REPAIR-AND-VERIFY — PARTIAL

**PARTIAL / NOT_AUTHORIZED_FOR_RELEASE.** Separate repair stage explicitly authorized by the user's “Разрешаю отдельный этап” reply on 2026-10-21, with at most two additional repair cycles. This supplements, and does not rewrite, the original [01A checkpoint](CLINICAL-SAFETY-IMPLEMENTATION-01A.md). The stage is not fully accepted: remaining tests and one MEDIUM review finding are unresolved.

## Task brief and boundary

Goal: remove sharing deadlock/catalog starvation and UI regressions, then prove containment through focused regressions, deterministic races and synthetic browser evidence. Sources of truth: original 01A authorization plus the explicit separate-stage reply; historical D04.2 approval remains unchanged. C3/R3, complex budget, continuation mode, root sole writer and one independent read-only security reviewer. Preserve dirty work, retained DBs, historical evidence and earlier previews. No correction, release, notification, real data, commit/push/deploy or external project writes.

## Implemented repair

`appointment-medical-sharing.service.ts`: exact Owner/Clinic contexts materialize allowed source visit IDs under deterministic ordered root leases before any share row lock. Revoke now acquires the context first; create replay also obtains current root admission. View/refs accepts the admitted set and adds no later root lock. Result/amendment reads cannot introduce a new unleased root. SQL filters result/amendment visit IDs before LIMIT 201, so restricted references cannot starve unrelated references. DOCUMENT lineage is not invented.

`clinical-restriction.ts`: explicit persisted safety flag also denies content when consuming the root projection. `PetDiaryScreen.tsx`: browser listeners are registered only when window event APIs and document exist; native AppState remains supported. `pet-api.ts`: older responses without the availability flag retain their prior parsed shape. `PetDiaryScreen.test.tsx`: added warmed-cache/revalidation/restriction test. `clinical-incident.integration-spec.ts`: added real PostgreSQL sharing/authority/idempotency/read/publish race cases and a fresh private browser fixture. New isolated source harness under `dev/clinical-safety-01a-repair/`.

No migration was edited. Forward migrations were applied to new empty child databases; populated legacy preservation evidence from unchanged migration 171982 is reused from the original checkpoint (78 migrations). No new claim that legacy HTTP/sharing coverage is complete.

## Actual checks

| Command/check | Result |
|---|---|
| Backend npm run build | exit 0 |
| Repair check.mjs unit | exit 0, 47 PASS |
| Owner focused tests, final | exit 0, 14 PASS |
| Owner TypeScript | exit 0 |
| Clinic TypeScript | exit 0 |
| Repair run.mjs guest-regression | exit 0, 16 PASS |
| Expanded integration, first attempt | exit 1, TS2345 in new test helper |
| Expanded integration, final | exit 1, 8 PASS / 2 FAIL; afterAll also timed out |
| Chrome browser.mjs | exit 1; no completed screenshot/width/Axe matrix |
| git diff --check | exit 0 |

Unique final test counts across these disjoint suites: **85 PASS / 2 FAIL**, plus failing integration hook. The earlier 13-test Owner pass is superseded by the final 14-test run; it is not added again. Type/build success is not UI acceptance.

Eight passing integration tests cover initial report/restriction/double diary/source preservation, frozen active visit, current membership downgrade and expired grant denial, exactly-one restriction/audit/outbox, read-before-restrict and restrict-before-read, publish-before-restrict and restrict-before-publish, plus private browser fixture export. Barriers pause after actual database locks, and tests observe actual pg_stat_activity lock waits. Fixture export is one test, not a containment scenario. Passing assert groups are not counted as separate tests.

The two failures remain blocking: legacy sharing helper passes undefined X-Patient-Proof; list/revoke test requires a particular root lock wait that was not observed. These failures do not demonstrate a content bypass, but they leave the sharing runtime proof incomplete. The afterAll hook timed out with an open request; after terminal FAIL was recorded only this stage's hung Jest parent/child were terminated. No prior service or database was stopped.

Chrome was actually launched. The browser fixture is LEGACY_COMPLETION without a current target assignment; the vet workflow overview correctly returns 404 while incident metadata remains separately scoped and available. Consequently incident controls were not rendered at that selected route. Owner navigation also timed out, and a pending response wait rejected. No report/restrict browser action is proved; no screenshot/keyboard/Axe acceptance or gallery exists. The stale intermediate browser RUNNING receipt is explicitly reconciled to terminal FAIL using process exit 1, not silently called PASS.

## Independent review and limits

One read-only reviewer confirmed both previous sharing findings fixed in code and the native guard fixed. New grouped MEDIUM finding remains: known 401/403/404 mutation denial in publish/amend/save must synchronously clear all local clinical text/pending state before another network request. Current publish/amend branches only show a notice; save's follow-up read may fail before cleanup. Thus CACHE_CLIENT_KNOWN_STATES=PARTIAL. No full security PASS. See [review](evidence/CLINICAL-SAFETY-01A-REPAIR-AND-VERIFY/review.md).

The repair limit is exhausted: cycle 1 repaired the four known issues and implemented the expanded validation; cycle 2 corrected the new test helper's type/route/legacy setup and added publish/cache evidence. The remaining fixture/test failures and UI finding were not repaired in a third cycle. Browser failure also remains uncorrected. Efficiency **INEFFICIENT**: reusable harnesses and one reviewer kept scope bounded, but newly written test/fixture mistakes consumed the second cycle and prevented acceptance. No unbounded retry loop or weakened assertions.

## Environment, previews and preservation

New dedicated container `clinical_workflow_01_9995eeba34b6467c9d3821a618ba0303-postgres-1`; exact host 127.0.0.1:59302, user/owner clinical_synthetic, environment test. New case DBs are retained; none was reset/reseeded. Integration final DB `clinical_workflow_01_fd56c6b17894470db8093605e7d451c7`, guest regression DB `clinical_workflow_01_6971cad220604acbac407ad6f30883c7`. The harness verifies exact manifest URL/container label/binding and live DB name/owner/user/port before mutation. Browser verifier also checks workflow marker and Owner/Pet. No prior 01A or workflow fixture DB was used for mutation.

Diagnostic processes remain: API http://127.0.0.1:3351, Clinic http://127.0.0.1:8361, Owner http://localhost:8131. Private fixture tokens are local ignored files, never evidence/public output. New Clinic build directory is separate. These URLs are diagnostic previews, **not accepted E2E**. Previous previews remain running untouched.

Branch `agent/product-uat-01`; HEAD unchanged `8dc349810480d253b363a262377494caecaba3a0`; index empty. No stage/commit/push/merge/deploy. Existing dirty work and historical 01A/D04.2 evidence retained. Next bounded work, if separately authorized: synchronous denial invalidation, fix verification helper/barrier expectations, create a correctly assigned target browser fixture, and finish mandatory browser/sharing/legacy checks. 01B correction/release remains outside scope. Clinical/privacy approvals PENDING; G01 BLOCKED_EXTERNAL_AUTHORITY; full D04.2 NOT_APPROVED_FOR_REAL_PILOT; real medical data/release NOT_AUTHORIZED.
