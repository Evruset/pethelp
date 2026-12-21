# PRODUCT-UI-PARITY-02 — Clinic Booking Journal

Status: **PARTIAL**. The supported daily workflow is implemented and verified through the retained isolated backend. Full Atlas parity and real browser-toolbar200% zoom are not claimed. No human/Pilot/Go-Live approval is inferred.

Baseline: `/Users/evrusetskiy/work/pethelp-product-uat-01`, branch `agent/product-uat-01`, HEAD `8dc349810480d253b363a262377494caecaba3a0`. Existing dirty work retained; [baseline Git state](evidence/PRODUCT-UI-PARITY-02/baseline-git-status.txt), [baseline hashes](evidence/PRODUCT-UI-PARITY-02/baseline.json). Atlas provenance reused: `174bbf020000475775d396fd1e6946dc4365711d2bddf928647733129bdfbffb`; existing normalized `clinic-journal` TARGET references. No new baseline or screen ID.

## Implemented behavior and data authority

`/appointments` is the daily journal when the existing workspace-home and registry features are enabled. Original Upcoming/History registry remains at `?view=registry`, and remains the default when workspace-home is disabled. A queue-only reader cannot gain registry access through this fallback.

The journal shows branch identity, an explicit working day, previous/next/date/Today navigation, pending requests and appointments as separate sections. Calendar initialization uses validated serverNow and authoritative branch timezone, with labelledUTC fallback if the legacy payload omits context. There is no device-calendar fallback. A validated day is preserved in appointment detail/back URLs; arbitrary return URLs are ignored. Same-day Today is a no-op, preserving loaded/in-flight records.

| Surface / block | User task and action | Existing source / trust | Decision |
|---|---|---|---|
| Branch/day | Know which branch/day is being processed; navigate days | Exact-scoped workspace-home metadata, serverNow/timezone | Added to journal; no duplicate business clock |
| Pending requests | Inspect and decide an eligible request | Existing scoped queue, server versions/SLA/audit facts | Reused embedded Queue; projection filters only display, globalFIFO retained |
| Confirm/decline/alternative | Execute authorized existing Core command | Existing handlers, BFF and backend role/scope checks, If-Match/idempotency/readback | Reused; no optimistic confirmed status or parallel state machine |
| Appointments | Inspect real bookings and current statuses for the day | Both existing Upcoming/History registries, validated DTO/cursors | Reused cards in a compact list; cancellations can exist in History before their visit day |
| Detail/history | Inspect authoritative appointment facts/available operation history and return to day | Existing detail BFF/ClinicAppointmentDetail/AppointmentOperations | Added validated day backlink and cap/flag-gated related links |
| Schedule/patient links | Open the same branch schedule or existing patient route | Existing `schedule.read` / `patient.admin.read` and patient feature flag | Retained/added according to authority; petID never creates consent or patient qualification |
| Counts/summary | Understand loaded request coverage | Loaded queue rows only | No KPI, invented total, doctor/contact/room/arrival facts or decorative statistics added |

Read contracts reused unchanged:

- `GET /api/clinic/:clinicId/locations/:locationId/workspace-home`.
- `GET /api/clinic/:clinicId/locations/:locationId/booking-queue` → existing first50 global pending rows.
- `GET /api/clinic/:clinicId/locations/:locationId/appointments?bucket=upcoming|history&limit=100&cursor=...`.
- `GET /api/clinic/:clinicId/locations/:locationId/appointments/:appointmentId` and existing hold/audit inspection where enabled.
- Existing POST hold confirm/decline/request-notes/alternative-slot handlers; no new API, backend code, migration, dependency or Booking Core rule.

Daily appointments scan BOTH sorted buckets, two pages per bucket per interaction, retaining opaque cursor context. Further reads remain available until the selected day is covered. Duplicate/order/cursor-cycle/scope/conflicting-snapshot responses fail explicitly; interrupted or incomplete reads never become business-empty. Cross-bucket snapshots are not atomic, so conflicting records require a fresh read rather than client status selection.

Access: server/client require exact clinic/location scope and the existing relevant read capability; individual feeds stay separately gated. Command visibility additionally requires existing CLINIC_ADMIN/CLINIC_RECEPTIONIST roles, matching existing BFF/Core authority. No invented confirm capability. Subject/roles/caps/scopes/branch identity keys unmount old protected children;401/403 and session/scope loss hide both feeds and detail, abort outstanding reads, and prevent late responses from repopulating the old journal. Native decision/reason/alternative dialogs retain modal focus; controls remain blocked during active writes. Existing globalFIFO index is calculated before day filtering, including expired untransitioned heads.

## Actual journeys and evidence

[Atlas/Actual gallery](evidence/PRODUCT-UI-PARITY-02/index.html), [comparison and SHA256](evidence/PRODUCT-UI-PARITY-02/comparison.json), [real backend results](evidence/PRODUCT-UI-PARITY-02/real-results.json), [final-build captures](evidence/PRODUCT-UI-PARITY-02/final-capture-results.json), [controlled UI states](evidence/PRODUCT-UI-PARITY-02/controlled-results.json).

Retained database: `synthetic_multiclinic_v4_r_4f809ec21a36`. One uniquely named QA pet and two QA holds were added through existing Owner APIs; no SQL state writes, old-fixture processing, reset/reseed, volume deletion or worker activation. Fixture IDs are retained in `dev/product-ui-parity-02/fixture.json` so the two business commands are not repeated.

Executed through real built UI: branch-local default day under a different device timezone; admin/reception pending rows at390/768/1440/720CSS; native request inspection/Escape/focus return; confirm then authoritative Owner/clinic status; appointment detail/day return; reject with a reason then authoritative Owner readback; same-branch authorized schedule navigation. Actual stale-version409 (`SLOT_VERSION_STALE`) and foreign-clinic403 were also verified against this retained backend. Final queue has0 waiting rows. A real post-midnight read (2026-10-14T21:07:13.938Z) initialized2026-10-15 in Europe/Moscow while the browser used America/New_York; no fake clock was used. Confirmed appointment and declined hold remain retained.

Decline semantics are **Core RELEASED**, presentation `NOT_CONFIRMED` / «Отклонена»; no DECLINED state was invented. The initial harness wrongly expected DECLINED after a successful real decline. A read-only reconciliation corrected the expectation and verified the existing state, presentation and history without repeating the command; [original failed attempt](evidence/PRODUCT-UI-PARITY-02/real-attempt1.json) is retained. A final read-only capture initially expected the wrong existing schedule heading; only that selector was corrected, with [attempt retained](evidence/PRODUCT-UI-PARITY-02/final-capture-attempt1.json).

There are20 real screenshots plus controlled loading/empty/error/stale/conflict/access-loss/queue-prefix/read-only/reflow states. Sources are labelled REAL_RETAINED_FIXTURE or TEST_INJECTED_BUILT_UI. Serious/critical Axe violations and page horizontal overflow are0 in recorded captures. Real captures also assert rootScroll0, no header overlap and no unexpected console/runtime/HTTP errors.720CSS reflow was checked, including below-fold trigger/confirmation keyboard reachability, complete focused-button viewport geometry and Escape focus return; it is not a claim of automated Chrome toolbar200% zoom. Earlier controlled aggregate JSON was overwritten by a later focused run; its13 entries were restored from executed passing capture assertions and preserved PNGs, with explicit provenance. Capture aggregation now merges by state ID.

## Checks and review

Final Git:100 status entries (68 modified tracked files +32 untracked entries),0 staged files,0 deletions; branch/HEAD unchanged. This includes pre-existing dirty work, not100 new changes.

Final exact check counts/paths and Git state are recorded in [verification ledger](evidence/PRODUCT-UI-PARITY-02/verification.json); successful focused logs are alongside it. No unexecuted checks are counted as PASS.

- Calendar + both-bucket loader:10 meaningful contract tests PASS (timezone/day/leap/DST, both buckets, partial pagination, exact cursors, ordering, duplicates/cycles, cross-scope/conflicts,401/403/503 propagation).
- Daily journal:12 core E2E PASS plus4 initial/error/access states PASS; final720CSS keyboard reachability check:1 PASS. Total17 journal cases.
- Existing Queue:25 focused tests PASS, including FIFO/expired head/clock/idempotency/conflict/alternative/keyboard.403 retry expectation now requires purging protected data and a fresh page/session check.
- Original registry:25 tests PASS; additional queue-only/disabled-home guard verification:2 PASS (one existing default-fallback case intentionally rechecked after the guard change). Detail:29 tests PASS, including safe day backlink,401 purge and existing operation uncertainty/concurrency regression. Rollback-only tests skipped where feature-enabled; never counted PASS.
- Portal production build and TypeScript: PASS.97 unique affected Portal E2E cases PASS; rollback-only skips excluded. `git diff --check` checked at final reconciliation.
- Independent source review: PASS / NO VETO after same-day selection, explicit timezone propagation and feature-flag compatibility repairs. Independent visual review: PASS_WITH_DOCUMENTED_DEVIATIONS for8 inspected images; no clipping/overlap found. Final focused guard/reflow checks pass. The first native Tab test was overly strict about browser Chrome; the recorded trail proves no focus reaches background controls.
- Existing synthetic25/25, Backend/Core and unrelated Owner/Vet/landing gates are REUSED_STICKY_PASS. No covered backend/API/state/consent contract changed; no unrelated broad suite was rerun.

## Residual TARGET differences and exit verdict

| Criterion | Verdict / limit |
|---|---|
| JOURNAL_FUNCTIONAL | PASS for supported existing day/read/confirm/reject/detail operations; unsupported TARGET operations remain excluded |
| JOURNAL_ACCESS | PASS for executed exact-scope/role/access-loss checks; existing server command authority unchanged |
| JOURNAL_E2E | PASS for the genuine integrated confirm/reject/readback/detail/back/schedule journeys; controlled failures are identified separately |
| JOURNAL_VISUAL | PARTIAL; measured geometry/Axe and bounded independent visual review pass, but full Atlas composition and real toolbar zoom are not accepted |
| PRODUCT_UI_PARITY_02 | **PARTIAL** |

Material visual deviations: Atlas desktop uses parallel request/visit panels and summary cards; actual retains a full-width globalFIFO table followed by the daily appointment list. Existing branch/role sidebar and repeated scope/date/synchronization context remain, reducing above-fold density. These are documented deviations, not exact visual parity. Vertical/internal scrolling is necessary to reach lower sections; dedicated reflow action reachability is recorded in the focused ledger.

Concrete remaining limitations:

1. Queue contract has no cursor/total beyond the first50 global rows. At50, a day-filtered empty result is explicitly incomplete. Full large-queue day/history completeness needs an existing-backend extension/product decision; no synthetic success is displayed.
2. Separate registry snapshots can race; conflicts fail with a refresh rather than authoritative client reconciliation.
3. Arrival, at-doctor, room/doctor counts/assignment, photos/contact facts absent from the projection, staff-created Owner booking and full rejected-request journal/history do not have supported journal contracts. Existing Pilot flags continue to hide alternative/audit surfaces where disabled; supported legacy alternative handler is retained and regression-tested, not enabled for Pilot.
4. New petID does not establish a qualified patient/consent relationship. Patient links are authorized route navigation, not a promise that a clinical patient projection exists. No consent or medical data was added to manufacture evidence.
5. Full Atlas desktop composition and actual browser-toolbar200% zoom remain open visual acceptance. Automated reflow/Axe evidence is bounded and does not certify all accessibility behavior or human UAT.
6. Future-date visit completion remains BLOCKED_PRODUCT_DECISION, unchanged. No new P0/P1 defect was found in the bounded reviews/tests; these residual TARGET/acceptance items remain open. No human/provider/native/Pilot/Go-Live gate was simulated.

No commit/push/merge/deploy/Jira/Confluence writes; no applied migration, production data or original workspace edit. Root was the sole writer; two reused read-only agents covered separate source/visual risks. Scope remained this journal. Efficiency: ACCEPTABLE; focused failures were classified/repaired, passed unrelated gates stayed sticky. Historical tool/token counts are not reconstructed.

## Launch

The local retained stack uses the accepted built Portal. From the worktree:

```sh
cd /Users/evrusetskiy/work/pethelp-product-uat-01
PATH=/Users/evrusetskiy/.nvm/versions/node/v22.22.2/bin:$PATH SYNTHETIC_DATABASE_NAME=synthetic_multiclinic_v4_r_4f809ec21a36 node dev/synthetic-multi-clinic/start.mjs
```

Portal: `http://127.0.0.1:3320/clinics/39fe9cd3-6991-47a6-82bf-a2aec0c10807/locations/fde1b346-e64b-40f2-aaf8-cc80bb578fc2/appointments`. Existing retained account login flow applies; no credentials/session artifact is published. The launcher also starts the existing local Backend/Owner runtime; it does not seed or migrate.
