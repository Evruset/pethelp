# UX-EXPERIENCE-02C — Guest E2E and expiry reliability

2026-10-20 · machine delivery **COMPLETE within isolated web scope**. Human/native/production acceptance is separate. Worktree `pethelp-product-uat-01`, branch `agent/product-uat-01`, HEAD `8dc349810480d253b363a262377494caecaba3a0`; prior dirty work preserved.

[Acceptance](UX-EXPERIENCE-02C-ACCEPTANCE.md) · [Browsable evidence](evidence/UX-EXPERIENCE-02C/index.html).

## Implemented behavior

- Existing public catalog, guest contexts/create/status/revoke APIs and canonical Booking Core are reused. No API identity/schema migration, new engine, account/pet fabrication, OTP, phone matching or provider added.
- Guest details now lead to **Проверьте заявку**, with editable contact/pet summary before sending. The button becomes ready after the existing server's one-second context minimum; fast completion previously received a real429. Backend protection is unchanged.
- Receipt shows only authoritative states. Pending is explicitly unconfirmed; confirmed no longer repeats its badge. The browser-tab storage/recovery limitation and absent SMS/email are explicit. Registration invitation no longer suggests an implemented claim/transfer workflow.
- Owner detail uses the canonical1040px detail rail, prioritizes visit facts and puts intact real history behind disclosure. Alternative proposals retain their existing action/context wording. Existing list grouping (requires action/pending/confirmed/history) is preserved and freshly exercised.
- Clinic queue labels describe time remaining in Russian instead of SLA jargon; the decision dialog explains FIFO and the response deadline. Mobile return control no longer shrinks into single-character lines. Actions retain existing authority, ordering and consequential decision context.
- `HOLD_EXPIRATION_ENABLED` independently controls the existing canonical expiry scheduler, falling back to `WORKERS_ENABLED` when absent. Explicit invalid values fail configuration. Startup runs immediately, then every15seconds; no unrelated workers are enabled. Health adds enabled/interval/freshness diagnostics. Existing batch100, transaction/DB-clock eligibility, row locking, audit/outbox and retry algorithm remain intact.

## Actual integration and safety

Created a new database from a verified empty migrated template: `owner_visual_polish_01_ux02c_63b77d48a1f2404f98868bfe5e9b096c`, `127.0.0.1:55518`, owner `polish`, test environment. Fixture and runtime harnesses verify identity before writes. No retained database, earlier33requests, historical Owner/Guest request or evidence was reset/reseeded/dropped/edited. No applied migration changed.

Two uninterrupted fresh-context browser paths pass: clinic-first and service-first → details → review → real201pending → actual clinic FIFO confirm200 → guest authoritative CONFIRMED. Clinic-first drops the response after dispatch and recovers by scoped read, with one create and one appointment. A further keyboard-operated guest/clinic journey passes with modal focus restoration. No mocked booking response/bootstrap replay supports these gates. Credential/receipt files remain in private temporary files; evidence JSON contains synthetic booking IDs/readback, never receipt/session secrets. No contacts enter diagnostic messages.

A fresh Owner UI request uses an existing synthetic owned pet → clinic FIFO → Owner detail and MyBookings CONFIRMED. All three roles preserve authoritative time/state. SQL final state:5guestconfirmed +3Ownerconfirmed +2expiredfixtureholds;8appointments; slotheld0/booked8.

Command accounting:5accepted guest create HTTP commands,1guest429 rejection before create,1Owner create HTTP and2Owner Core creates;8successful confirmations (6Clinic HTTP +2Core), plus deliberate negative authority/version/FIFO probes. Two initial expired fixture rows were inserted with DB-clock deadlines already past; **no deadline timestamp UPDATE**. Exactly2holds expired, each with one audit and one outbox event. Dedicated expiry runtime started/restarted twice; concurrent direct invocations returned1+0, repeated invocation0. Preview scheduler is now continuously running separately from other workers; its no-op periodic cycles are not misreported as expiry mutations.

## Evidence boundaries and repairs

Initial failures are retained, not rewritten into a clean first run: one fast guest429; an ambiguous duplicate status selector after successful confirmation; a shared-queue harness collision; an incorrect exception-property assertion and serialized-Date assertion in expiry harness. SQL reconciliation accounted for the first actual successful Core confirmation. Resumed guest evidence is labelled separately from the two later uninterrupted journeys. Test data commands were never replayed blindly. One UI regression found by focused tests (alternative explanation hidden for an underlying CONFIRMED appointment) was fixed before final PASS.

Seven-width QA390/430/768/1024/1440/1920/2048 covers Guest form/review/pending/receipt, availability, Owner pending/result/list/detail and clinic decision. Final affected captures have serious/criticalAxe0 and outeroverflow0. Genuine Chrome tabs zoom200% gives720CSSpx/DPR2;320px reflow passes after allowing resize rendering to settle. Keyboard path includes selected slot, forms, review, send, clinic modal, focus restoration and status refresh. Screenshots were inspected for hierarchy; the empty history column and narrow mobile back control were corrected. This is machine heuristic review, not human usability research.

Focused unique tests:7expiry worker,4Guest form,3guest API,9Owner appointments,7receipt states/errors =30passing tests across affected runs (some runs overlap; not a single30-test invocation). Backend build, Owner/Clinic TypeScript and `git diff --check` pass. Owner targeted lint has **one pre-existing** `react-hooks/set-state-in-effect` error in the unchanged GuestReceipt read effect; no new lint errors/warnings. Canonical token contracts/unchanged availability/business semantics reuse prior sticky evidence. Independent read-only reviewer: PASS/no veto; independently ran expiry7/7. Browser/privacy results were reviewed as evidence, not independently rerun.

## Operational expiry contract

Runs inside each backend instance through WorkersModule; `HOLD_EXPIRATION_ENABLED=true` enables only this scheduler even with `WORKERS_ENABLED=false`. Startup +15second interval, canonical maximum100rows/cycle; an interrupted transaction rolls back and next startup/cycle reclaims remaining eligible rows. Per-process nonoverlap and PG `FOR UPDATE SKIP LOCKED` protect concurrent instances; DB clock determines eligibility. An earlier unexpired request cannot be bypassed. An expired row may remain visible until canonical processing; the UI never deletes/skips it.

Monitor `/health` → `bookingExpiration`: enabled, healthy, lastSuccessAt, failuresTotal, overdueCount/oldestOverdueAgeSeconds. Healthy means a success within45seconds and not stopping, not a production SLA. Health endpoint overall status is liveness, so operational alerting must inspect this nested object. Disabled/stopped expiry allows backlog to grow; safely recover by restoring the flag/process, or authenticated `POST /internal/workers/expire-holds` using the existing service token. Never change deadlines or delete queue rows. Runtime recovery is verified locally; deployment alert wiring, public reverse-proxy IP policy, retention worker operations and production readiness remain unverified.

## Preview / reproduce

Node22 on PATH: `node dev/ux-experience-02c/start.mjs` reuses only this task runtime and never seeds/migrates/books. Existing historical ports remain untouched. Owner: http://localhost:8108. Clinic: http://127.0.0.1:8331 (existing synthetic staff session required). API health: http://127.0.0.1:3328/health. Gallery: http://127.0.0.1:8341/index.html. Detailed scenario scripts have one-run guards; inspect state before resuming, never rerun creates.

## Residuals / next

Human usability research and native AT NOT_VERIFIED; PO visual acceptance PENDING; production readiness NOT_VERIFIED. Guest recovery after browser-tab loss and cross-device claim are absent; direct-peer rate-limit policy needs trusted proxy reconciliation before public rollout. No verified openP0/P1 in this bounded02C implementation; existing lint debt and provider/operational rollout work remain explicit. No commit/push/PR/merge/deploy or Jira/Confluence writes.

Efficiency **INEFFICIENT**: one read-only reviewer, zero parallel writers; avoidable harness repairs and shared-queue collision expanded calls beyond the complex budget. Discovery was frozen and only already-required implementation/acceptance streams were finished. No token totals invented. Proceed to explicitly requested UX-EXPERIENCE-03 without repeating green02C gates.

### Canonical adapter follow-up during03
The fresh03design gate found newly duplicated review spacing literals that the02Csticky assumption had missed. These were replaced with existing canonical tokens; queue return geometry uses existing classes and retains its accessible name. Fresh canonical gates pass.02Ccaptured images remain capture-time evidence; its guest/Core/FIFO/privacy dependencies are unchanged and were not replayed.
