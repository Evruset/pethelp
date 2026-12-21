# Variant A — public portal and separate account · 2026-11-02

IMPLEMENTED. Local Owner app at http://localhost:8158 uses the selected structure from VETORA-UX-REVIEW. This checkpoint implements the public web information architecture; it does not claim human visual acceptance or real-device/UAT execution.

The public homepage has top navigation, one account entry, a compact hero, one search, existing service category icons and a three-clinic overview. Removed homepage search tabs, duplicate hero buttons, public quick strip and local clinic filter. The complete directory includes both API bookable clinics and all eight existing reference branches; reference cards retain external official links and are never given invented booking IDs. Unified search groups services and clinics separately using existing public APIs and the existing directory. Result filters select all/services/clinics; clinic names/addresses and service names have independent matches. The search string and result kind survive opening a clinic and returning. Same-named service choices carry their composition or clinic origin in accessible labels and retain exact offers.

The account keeps personal navigation; the public portal has no sidebar or mobile personal navigation, including the authenticated explore route. The shared header's public links from the account open authenticated explore, while its account entry returns to the account. Guest receipt access remains conditional on locally saved submitted/uncertain receipts, without login. Existing session guards and booking authorization remain intact. Existing images, photos, palettes and dependencies are retained. No open-now, hours, doctor search, symptom search or favorites added.

A directly affected existing catalogue bug was found by the clinic-first regression: CatalogOverview hid its child CatalogOffer during a shared-query background fetch; remounting the child started another stale-query fetch. Keeping the successful same-clinic overview mounted breaks that loop. The offer component still withholds price/availability during refresh, hides failed data and checks species eligibility; existing catalogue tests cover these cases.

Changed application files:

- `apps/owner-app/src/ui/VetoraShell.tsx`
- `apps/owner-app/src/ui/OwnerLayout.tsx`
- `apps/owner-app/src/guest/DiscoveryHome.tsx`
- `apps/owner-app/src/guest/PublicAggregator.tsx`
- `apps/owner-app/src/guest/PublicSearchResults.tsx` (new)
- `apps/owner-app/src/guest/PublicSearchResults.test.tsx` (new)
- `apps/owner-app/src/guest/PublicAggregator.test.tsx`
- `apps/owner-app/src/clinics/ServiceDiscoveryScreen.tsx`
- `apps/owner-app/src/clinics/use-service-discovery.ts` (new; existing query extracted for reuse)
- `apps/owner-app/src/clinics/ClinicCatalogScreen.tsx`
- `apps/owner-app/src/app/(app)/explore.tsx`

Delivery artifacts: this report, `dev/vetora-portal-a/TASK.md`, `dev/vetora-portal-a/verify.mjs`, `docs/product/evidence/VETORA-PORTAL-A/` (home/directory390/768/1440 and verification JSON), appended `docs/ai/current-state.md`.

Validation:

- `npm run typecheck`: PASS, exit0.
- Existing focused ServiceDiscoveryScreen, clinic-directory and foundation-screen tests: PASS, 11 tests. Initial combined run also exposed a clinic-first PublicAggregator timeout; not hidden as a passing batch.
- `npm test -- --runTestsByPath src/guest/PublicSearchResults.test.tsx src/guest/PublicAggregator.test.tsx --testTimeout=15000`: PASS, 2 suites/7 tests, 8.716s. Includes both booking entry paths, exact offer handoffs, duplicate names and clinic-origin return.
- `npm test -- --runTestsByPath src/clinics/ClinicCatalogScreen.test.tsx`: PASS, 17 tests, including stale price/error/mismatched identity/species/availability handling.
- `node dev/vetora-portal-a/verify.mjs`: PASS. Nine public interaction checks, Enter-submit, API-error fallback, saved guest receipt heading without login,390/768/1440 homepage Axe0/overflow0 and directory overflow0. Uses deterministic browser-local API fixtures and a synthetic receipt, not production data.
- Independent read-only reviewer: PASS / NO VETO after correcting clinic-return origin and accessible service labels and reviewing the catalogue observer fix. Prior validation veto cleared by final test evidence.
- Focused `git diff --check`: PASS.

Limits: authenticated explore/account separation has type and independent source review, without a new real authenticated browser/device run. Browser API fixtures do not establish live provider availability. Existing test harness emits React act warnings. No human visual approval, real booking, commit, push, PR or deployment performed.

Efficiency: INEFFICIENT. Root sole writer and one read-only reviewer; targeted discovery, no repo-wide indexing/RAG or full suite. Repeated native timeouts and two test harness path/selector mistakes required extra commands and diagnostics before the shared-observer loop was isolated. One initial review repair, one evidence-backed catalogue repair, and a mobile reserved-navigation-space CSS correction; successful checks were repeated only for affected source changes. Exact token usage unavailable.

## User correction — sidebar restored · 2026-11-02

The subsequent explicit request restores the public sidebar: Главная, Клиники, Услуги. Existing compact tablet rail and mobile bottom navigation are restored; the single header login and unified search remain. This supersedes this report's earlier sidebar-only-in-account behavior. Changed VetoraShell and the existing task/browser assertion; refreshed six screenshots and verification receipt. Typecheck, all nine browser scenarios, three viewport/sidebar/mobile/overflow checks, homepage Axe and diff-check PASS. Efficiency EFFICIENT for this bounded correction; no separate unit tests required for this layout-only adjustment.
