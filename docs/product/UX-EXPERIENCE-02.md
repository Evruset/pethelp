# UX-EXPERIENCE-02 — Owner product refinement

**Status: PARTIAL — implementation and bounded UI verification delivered; real Clinic follow-through verified after explicit authorization; uninterrupted fresh-context guest E2E and human/native gates remain open.** 2026-10-19. Continued worktree `pethelp-product-uat-01`, branch `agent/product-uat-01`, retained HEAD `8dc349810480d253b363a262377494caecaba3a0`. No new design baseline, token tree, backend capability or dependency.

[Acceptance matrix](UX-EXPERIENCE-02-ACCEPTANCE.md) · [before / Atlas / actual gallery](evidence/UX-EXPERIENCE-02/index.html) · [approved real Clinic→Owner gallery](evidence/UX-EXPERIENCE-02/approved-index.html) · [machine verification](evidence/UX-EXPERIENCE-02/verification.json) · [source-bound rows](evidence/UX-EXPERIENCE-02/comparison.json).

## Changes actually implemented

| Files | Observable improvement |
|---|---|
| Owner `home/OwnerHomeView.tsx`, `app/(app)/index.tsx` | Confirmed upcoming appointment and manual-pending request are separate, using existing state/bucket. Discovery remains available without a permanent pet. Pet health and account context are secondary, useful sections. Removed misleading «Добавьте первого питомца, чтобы записаться». Public browsing remains available even to a signed-in owner. |
| `guest/PublicAggregator.tsx`, `clinics/ClinicCatalogScreen.tsx` | A Home query transfers into the chosen clinic/service search. Both paths remain. Going back preserves the same service/time; choosing an incompatible clinic/location/service clears the old slot. Login remains optional. |
| `clinics/ServiceDiscoveryScreen.tsx` | Equal labels alone no longer establish comparable services. Known composition/conditions participate in grouping; absent/generic descriptions remain separate offers. Actual branch context distinguishes ambiguous choices. No invented taxonomy, ratings or price ranking. |
| `clinics/ClinicServiceScreen.tsx` | Indicative price is prominent beside the actual service. Known conditions or an explicit information gap are visible. Refresh is a quiet secondary action; Continue is the main action. Progress describes the real sequence. |
| `clinics/AvailabilityScreen.tsx`, `availability-periods.ts` | Clinic-local date/time groups: night00–05:59, morning06–11:59, day12–17:59, evening18–23:59. These are presentation groups, not invented working hours. All returned night slots remain reachable. A selected exact slot/version survives back navigation; date/service/branch changes invalidate incompatible selection. Existing refresh/version/server checks remain. Summary shows service, cost, clinic, timezone and selected time. |
| `pets/PetJourneyScreen.tsx` | Compact recognizable cards, balanced two-item grid, secondary Add, visible Continue disabled until selection. Profile health selection uses health-specific copy and returns to Profile; booking selection remains a separate intent. |
| New `home/ProfileScreen.tsx` | Pets/visits, privacy and session are grouped. Real supported links only. Logout is discoverable and secondary, with an actual cleanup-failure message. Profile return context is reset before Home entries. |
| `booking/BookingReviewScreen.tsx` | Human-readable transaction wording; unknown outcome refers to the same request. Existing details/edit-back/idempotency remain. Removed redundant duplicate result-detail action; the primary result action remains. |
| `ui/primitives.tsx` | Additive optional pressed/expanded semantics; web selectable radio cards activate with Space/Enter and respect disabled. This fixed a defect reproduced in a real browser. |
| `dev/design-system-01/gate.mjs` | Optional evidence destination isolates this task’s gate output; existing default remains. Canonical tokens, historical manifests and accepted evidence are unchanged. |

Tests added/updated: `PublicAggregator.test.tsx`, `AvailabilityScreen.test.tsx`, `ClinicServiceScreen.test.tsx`, `ServiceDiscoveryScreen.test.tsx`. Root-only production writes; one existing reviewer remained read-only. Exact pre-change source copies and hashes are under `dev/ux-experience-02/before-source/` and `intake.json`.

## Source and data truth

Canonical design system1.0.0 remains active. Verified Atlas SHA256 `174bbf020000475775d396fd1e6946dc4365711d2bddf928647733129bdfbffb`; final authored Owner functions supply visual direction. Guest-first PO policy overrides the signed-in/pet assumptions of Atlas Home. Wide Owner layouts are responsive interpretations of authored mobile hierarchy, not claimed authored desktop mockups. Current API fields determine facts/capabilities. Prices stay informational; unknown service composition is not silently equated.

Existing APIs used: public catalog, clinic/location service snapshot and availability; protected Owner pets, appointments/detail and medical-sharing reads; approved guest booking-context/hold/status protocol; existing authenticated booking-hold command. Clinic/Vet use existing exact-scope workspace/queue/appointments/visit APIs. No API fields, server state machines, RBAC, consents or clinical provenance were changed.

The observed01:00 availability is retained as returned clinic-local time. Presentation does not shift or remove it. Date labels still derive from API `observedAt` and API timezone, not device calendar. Existing SQL/DTO contracts remain authoritative; there is no client booking engine.

## Actual journey evidence

| Journey | Actual result / evidence boundary |
|---|---|
| Guest clinic-first | Real initial context issued by API; very fast first create returned429 with no hold. Resumed **the same real issued context and idempotency key**; one canonical create201 → current pending GET. Full facts in `journeys.json`, `guest-attempt-readback.json`, `journeys-resume.json`. |
| Guest service-first | Same two-phase recovery, real canonical201 once and pending result. `journeys-service-first.json`. Correct service identity retained into branch/time. |
| Unknown outcome | First resumed guest create was forwarded once, its201 response deliberately lost; UI recovered by authoritative GET. No second create POST. Saved bootstrap response was explicitly replayed only to restore the genuine unsubmitted context; booking/status responses were never simulated. |
| Registered owner | Real UI pet→service→clinic→time→review→create201→detail; Owner appointments readback contains the exact pet and MANUAL_CONFIRM_PENDING. One create POST. `owner-journey.json`. |
| Clinic follow-through | **PASS for the explicitly authorized fresh real scenario.** Normal canonical expiry processed33expiredholds while preserving rows/history; one new Owner UIcreate201 → exact soleFIFOhead with liveSLA → Clinic UIconfirm200 → Owner detail refresh and fresh-session MyBookings/detail show CONFIRMED. `approved-follow-through.json`, `approved-final-readback.json`. The earlier blocked attempt remains historical in `clinic-fence.json`; no old command was rerun. |
| Personal data | Actual Profile→Pets→return, Profile→authorized sharing read→return, and Profile→Home→Pets return-context regression passed. No grant, revoke, logout, pet creation or medical mutation was performed for these checks. |

The initial429 cause was not captured as a precise safe code. The contract’s minimum context age1second and the fast automated fill are a plausible explanation, not a retroactively proven response code. Read-only SQL proved both original contexts valid and unsubmitted. Resumption preserved their capability/key; this is **not an uninterrupted fresh-context browser E2E**, and that stronger gate remains NOT_VERIFIED. No new context was substituted to force success. Context/receipt secrets stay in0600 temporary files outside portable evidence.

Before the additional user approval, three new successful booking holds were created, in the already existing isolated DB `owner_visual_polish_01_20261018` on55518: two Guest and one Owner. Existing data/history were retained; earlier booking/outcome scripts were not rerun. Two initial rejected requests created zero holds. No backend/DB code changes, migrations, fixture recreation or retained55484 writes. The later approved scenario adds exactly one Owner hold and one Clinic confirmation: cumulative UX02 totals are two Guest and two Owner successful creates. No other new booking was authorized or sent. Original pending frames show their true capture-time state; the approved expiry later moved those old holds to EXPIRED.

## Fresh visual and automated checks

-18 fresh Before frames for nine Owner states at390/1440, including all five observed problems.144 fresh Actual states:14 Owner states plus four representative Clinic/Vet surfaces, each at390/430/768/1024/1440/1920/2048 and **actual Chrome zoom2** (1440physical→720CSS/DPR2).72 fresh authored Owner source frames; unchanged role source frames reused with SHA binding plus fresh authored2048 role frames. All144 source/actual physical dimensions match.
- Actual serious/critical Axe0 and outer overflow0 in144 states. Seven read-only browser checks cover query handoff, all returned time periods, radio Space, genuine zoom2/fixed action reachability, reduced motion/forced colors, authorized personal-data navigation and return-origin regression. This is focused web evidence, not a full native/AT or screen×error-state cross-product.
- Initial focused11suites/74tests PASS. After final affected changes, seven suites/51tests PASS; runs overlap and are not summed as unique cases. Seven canonical/history/negative-style tests PASS. Owner TypeScript and final web export pass; final logs and revision hashes are in evidence/checks.
- Existing Portal build/TypeScript and34+13 affected workflow tests from DESIGN-SYSTEM-01 are **REUSED_STICKY_PASS**: Portal production code, contracts and infrastructure were unchanged. Fresh representative role rendering covers32 states. No unaffected full backend/25-clinic/OCR/Pilot suite rerun.
- Scoped ESLint is **BASELINE_FAILURE**, not PASS: two `react-hooks/set-state-in-effect` errors and seven warnings. The exact two errors reproduce against saved pre-task Root/Availability source with the same installed ESLint. No rules were disabled; no unrelated state architecture rewrite was attempted. Baseline logs are retained.
- Independent read-only review initially vetoed stale-service restoration and a profile-return leak. Both were repaired, covered by tests/browser regression, and re-reviewed **PASS / NO VETO**. Keyboard radio and contrast findings from actual execution were also repaired. Full human visual acceptance is not inferred.

## Remaining issues and decisions

No open verified new P0/P1 in executed UI scope. Remaining P2/coverage: an extremely fast guest autofill can receive generic429 recovery; uninterrupted fresh-context guest E2E was not completed; expanded full-state visual/native/screen-reader checks remain open; some legacy styles remain registered. Initial failed attempts and their resolutions are explicit in `attempts.json`; no failed run is labelled PASS.

The user explicitly approved the bounded runtime operation, which completed without bypassing FIFO or changing PILOT_V1. The previous runtime permission blocker is resolved. The approval covers test-data execution only; it is not visual/product/human sign-off. Human usability research is NOT_VERIFIED; Product Owner visual acceptance is PENDING; FULL_PRODUCT_UX_ADOPTION remains PARTIAL. No product rule about future-visit completion changed.

## Preview

Owner: `http://localhost:8098`. Gallery: `http://127.0.0.1:8340/` when the scoped static server is running. Clinic fixture: `http://127.0.0.1:8321/clinics/fac26434-3994-46b2-ac58-dbc706104423/locations/b0f9e141-0dae-4222-bc9a-b5ec5ad5398f/`. Vet uses8320 and its existing authorized retained branch. Live components remain `http://127.0.0.1:8320/design-system/reference` and `http://localhost:8098/(public)/design-system`.

From the worktree, Node22 on PATH, existing UI runtime is reused:

```sh
PATH=/Users/evrusetskiy/.nvm/versions/node/v22.22.2/bin:$PATH node dev/owner-visual-polish-01/start.mjs
python3 -m http.server 8340 --bind 127.0.0.1 --directory docs/product/evidence/UX-EXPERIENCE-02
```

Do not rerun fixture, create, resume or outcome scripts: guard state records real command attempts. Existing user3310/8090 and task8320/8321 servers were retained. No commit/push/merge/deploy/Jira/Confluence writes.

## Continuation: 2048 px acceptance

Added18 fresh2048 Actual frames, nine fresh2048 Owner Atlas references and three authored role references. Existing126 frames were retained. All144 source-bound comparison rows have matching physical dimensions and SHA provenance. The guest-form2048 capture restores a genuine saved bootstrap response for UI-only rendering; it sends no API write and does not strengthen real uninterrupted guest E2E evidence. New script mode captures only2048; no green widths/tests/builds were repeated. Owner Home and Availability2048 were directly inspected, with a browser overview of all18actual2048frames for hierarchy, density, selected states, summary and fixed-control placement; no whole-product or Product Owner approval is inferred.

A narrowly scoped decision was requested for the fixture dependency. The user subsequently replied «Разрешить ограниченный изолированный прогон». That named operation is now executed; details and evidence follow.

## Authorized real Clinic→Owner continuation — 2026-10-19

The user explicitly approved normal expiry in the retained isolated DB and **one** fresh scenario after the33-record impact was disclosed. This approval does not cover visual acceptance, research, native AT or additional booking commands.

- Correct runtime OpenAPI endpoint: `POST /internal/workers/expire-holds`. The first attempt incorrectly used `/v1/internal/...`; its HTTP status was not captured because the harness treated Fetch `status` as a function. A fresh read-only preflight proved all33records still pending and unchanged. The wrong path did not dispatch the worker. One successful call of the correct endpoint returned200/expired33. Report **two HTTP attempts, one canonical worker execution**, not one HTTP attempt overall. Raw failure is retained in `approved-expiry.json`.
- All33original IDs remain, now EXPIRED with version advanced once. No reset, reseed, deletion, deadline modification, profile switch or enabling all workers. `approved-expiry-canonical.json` and `approved-final-readback.json` prove this; the legacy SLA worker was not used.
- One fresh authenticated Owner UIcreate201: hold `d2a548e3-ed0c-4a8f-881b-385ecad45d13`, exact existing fixture pet/service/branch/slot. This is the sole authorized additional booking. No bootstrap or outcome replay in this scenario.
- Actual Clinic UI verified the exact new soleFIFOhead with liveSLA, sent one confirm200/IfMatch1, and refreshed an empty queue. Owner saw CONFIRMED after refreshing the already open details and from a new browser context through MyBookings and details. Exactly one appointment exists for the new hold.
- Eight fresh1440×900 actual execution frames and eight matching source-bound comparisons: [approved-flow gallery](evidence/UX-EXPERIENCE-02/approved-index.html). Two new authored Owner booking/bookings reference frames; other sources reused with hash binding. These supplement the144-state width matrix; no all-width/Axe certification is inferred for every extra execution state.
- Independent read-only review: **PASS / NO VETO** for isolation, command counts and evidence boundaries. Production source hashes are unchanged; prior unit/type/build gates remain sticky. New real runtime evidence does not strengthen the earlier resumed Guest E2E into an uninterrupted fresh-context PASS.

## Current execution state

Delivery remains **PARTIAL** because uninterrupted fresh-context Guest E2E, human research/native verification and full-product adoption remain unverified. `REAL_BOOKING_STATUS_E2E=PASS` for the new authorized real Owner→Clinic→Owner scenario. The prior runtime BLOCKED audit is historical and is superseded by [execution resolution](evidence/UX-EXPERIENCE-02/execution-resolution.json). No further booking/confirmation/worker command is permitted by this one-scenario authorization; do not rerun guarded scripts.
