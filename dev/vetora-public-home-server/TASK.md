# Vetora public homepage with existing server journeys

## Goal

Apply the supplied guest-home composition and preserved Vetora visuals to the working Expo app, using existing canonical guest booking and server authentication rather than HTML demonstration state.

## Classification / scope

C2/R2; complex budget. Root is sole writer. Worktree: pethelp-product-uat-01; original reconcile worktree and its prior HTML prototype preserved. Bounded changes: public web homepage, search-region continuity, entry copy, focused tests and task/current-state evidence. No new authorization model, booking command, migration, dependency, provider or production-data changes.

## Acceptance

- Reference header/search/quick-actions/specialties/services/clinics/map/directions/pharmacies layout, retaining source artwork and token language.
- Connected services/clinics invoke actual PublicAggregator → availability → GuestBookingScreen → canonical guest backend and receipt. No auth prerequisite, invented slots or client confirmation.
- Login and registration invoke AuthJourneyProvider / Nest session APIs; first verified phone registers server-side. No browser-only session or client authentication bypass; OTP delivery remains an explicitly approved stub.
- Real reference clinic data stays visibly distinct from connected inventory. Public staff consent and real provider/onboarding gates are not fabricated.
- Region survives navigation; data-loading/error/empty, keyboard and 390/768/1440 responsive states covered.
- Existing dirty files and retained DB preserved. No commit/push/deploy authorized.

## Known prerequisites

User clarification 2026-11-09: retain OTP as a stub; no external delivery provider or SMS integration is required for this task. Docker was restarted by the user and responds. Verify real server/database behavior with explicit test OTP and isolated synthetic bookings. Internet clinic listings do not establish operational booking integration or consent to publish internal doctor profiles.

## Verification

Existing Owner package scripts: typecheck, focused Jest, changed-file ESLint; browser against real public read endpoints. Canonical guest/auth database checks only in authorized disposable fixture environment, never destructive auth setup against retained database. Independent review for auth/booking boundaries; git diff --check. Report external/tooling gates accurately.
