# Vetora public homepage — local server application

Updated: 2026-11-09, Europe/Moscow. Machine delivery: **IMPLEMENTED / READY_FOR_HUMAN_REVIEW** for the local application with the explicitly requested OTP stub. This does not grant production, real-clinic or Pilot acceptance.

## Working result

The supplied homepage composition runs in the actual React Native + Expo Owner App in `/Users/evrusetskiy/work/pethelp-product-uat-01` at **http://localhost:8158/**. The Nest API at **http://127.0.0.1:3368/** and PostgreSQL run in the isolated Compose project `vetora-home-server-20261109`. Both services are healthy. The database uses new project-specific volumes and synthetic data; existing QA/production databases and other worktrees were not changed.

The homepage retains the original Vetora logo, pet hero, dimensional icons, palette, rounded controls and approved clinic photography. Search, region continuity, specialists, source-price cards, connected offers, compact clinic cards, map, directions, pharmacies and guest favorites follow the supplied hierarchy. Four original dimensional icon copies were added without replacing assets. The standalone HTML is retained as a visual artifact.

Connected services enter the existing PublicAggregator → clinic → real availability → guest review → server receipt journey. Guest submission requires no login, Owner identity or permanent pet. Clinic/location/service/slot/version and idempotency remain server-authoritative. Reference clinics and prices stay explicitly labelled and lead to official sources; internet data does not create an integration or real schedule.

Login and registration use AuthJourneyProvider and Nest session APIs. First verified phone creates a server Owner identity and opaque persisted session. The user explicitly approved **OTP as a stub** on 2026-11-09. Local test code is **246810**; the login screen clearly states that messages are not sent. This hint requires `__DEV__` plus explicit stub configuration; the deterministic delivery stub remains fail-closed in production. No SMS provider, client authentication bypass or browser-only account was added.

Generic specialist navigation links to official directories. Internal staff publication/consent or specific-doctor booking authority was not broadened. Frozen MVP capabilities remain disabled; API health confirms PILOT_V1 with MIS, payments, telemedicine, insurance and emergency disabled.

## Verification

**New actual backend/database evidence:**

- Canonical Compose execution of `test/vetora-public-home-server.integration-spec.ts`: **4/4 PASS** on a fresh separately migrated test database.
- Real Nest HTTP request/verify/session/logout; invalid OTP rejected; first registration persisted; session revoked.
- Stub provider failure returns safe failure; production stub delivery disabled.
- Actual guest hold persists as `GUEST` with `owner_id=null`, `pet_id=null`; no new account/pet; same-key replay returns the same hold without capacity duplication; invalid receipts and protected Owner reads denied.
- Nonmember confirmation denied. Canonical authorized clinic service changes pending→confirmed; held/booked inventory updated. This is service authority proof, not clinic HTTP/portal or human-clinic acceptance.
- Backend TypeScript build: **PASS**. No production backend/controller/migration/auth-model code changed.

**Actual browser → API → PostgreSQL, no intercepted responses:**

`verify-live.cjs`: **5/5 groups PASS**, `TEST_ISOLATED_BACKEND_VERIFIED`, zero page errors.

1. Phone/OTP stub login creates real server identity/session; reload validates the retained session against the API.
2. Anonymous homepage live service → exact clinic → published synthetic slot → actual guest POST201 and `PENDING_CONFIRMATION`; no OTP request is made by this guest journey.
3. Reload restores the guest receipt without a duplicate submission or account association.
4. The exact synthetic clinic authority confirms through the canonical server service; the browser refresh reads `CONFIRMED` / «Вы записаны». Stored guest owner/pet remain null even though its contact phone also has a separately registered test Owner.
5. Server logout revokes the browser session; reload removes invalid stored credentials.

Confirmed guest page axe: zero app WCAG A/AA violations. Screenshots `live-otp-390.png`, `live-account-390.png`, `live-home-1440.png`, `live-guest-pending-1440.png`, `live-guest-confirmed-390.png` were visually inspected. External map contents remain outside the app's accessibility assessment.

**Prior affected client checks retained:** 42 distinct tests/seven suites, seven browser groups, six viewport axe assessments at390/768/1440, five keyboard assertions, types/lint and responsive/visual checks PASS. For the OTP-hint change, affected AuthJourneyProvider tests13/13, final Owner types and changed-file ESLint PASS. These13 overlap with the earlier42; they are not additional unique cases.

Independent read-only source/evidence review: **PASS** for the local app with the approved stub. `git diff --check` and new-file text whitespace checks PASS. No full-suite, commit, push, PR or deployment.

## Reproduction

Run from the correct worktree. Existing local Node22 and declared package dependencies were reused; the fresh backend container installed only its locked dependencies with `npm ci`.

```sh
docker compose -p vetora-home-server-20261109 -f docker-compose.local.yml -f dev/vetora-public-home-server/compose.yml up -d backend
/Users/evrusetskiy/.nvm/versions/node/v22.22.2/bin/node dev/vetora-public-home-server/run-owner.mjs
```

The local ignored `runtime.json` identifies exact task databases/ports; `fixture.json` contains only synthetic public fixture IDs, no credentials. `database.mjs prepare-test` refuses an existing test database; `fixture` refuses reseeding. Test execution requires exact test host/role/name, live DB ownership/shared comment marker and empty users. All migrations were applied only to new task databases. No applied migration was edited.

Focused integration command is recorded in `/tmp/vetora-server-integration.log`; it uses `docker compose ... exec -T -e DATABASE_URL=<task test DB> backend npm test -- --runTestsByPath test/vetora-public-home-server.integration-spec.ts --runInBand`. Never substitute a retained database: the guard deliberately rejects it.

## Evidence and repaired harness attempts

Evidence: `/tmp/vetora-public-home-server/live-browser.json`, screenshots above, `/tmp/vetora-server-integration.log`, `/tmp/vetora-backend-build.log`, `/tmp/vetora-otp-tests.log`, `/tmp/vetora-otp-types-final.log`, `/tmp/vetora-otp-eslint.log`.

Initial isolation-check attempt failed before writes because database comments require `shobj_description`, not `obj_description`. Live metadata showed the expected role/markers and zero test users; corrected before retry. Initial failure log is retained as `/tmp/vetora-server-integration-initial-failure.log`.

Two browser harness attempts completed login/submission/receipt restoration but stopped in the confirmation fixture helper: first used an incorrect metadata projection; the next correctly hit the canonical FIFO guard because an earlier owned fixture request was still pending. Both earlier synthetic requests were then confirmed using the canonical service in FIFO order, with no reset, delete or guard bypass. Historical browser reports are retained as `live-browser-first-attempt.json` and `live-browser-second-attempt.json`; latest full run is PASS. These attempts do not indicate or claim real clinic execution.

## Remaining limits

- OTP is an approved test stub; messages are not delivered. This is not production phone-ownership verification.
- Only the clearly named synthetic clinic has local server inventory. Real internet clinic listings remain references until operational onboarding, schedule publication and applicable doctor consent are established.
- Clinic confirmation proof invokes the canonical scoped service, not the clinic portal/HTTP UI. Native devices, external providers, signed builds, human UAT and Pilot readiness were not claimed.
- The isolated development runtime intentionally disables background expiry/workers. It remains running for user review; no production deployment or global data operation occurred.

Efficiency: INEFFICIENT due fixture/metadata correction passes. Root was sole writer; one read-only validator reviewed isolation and final evidence without redundant test runs. Exact token usage is unavailable.
