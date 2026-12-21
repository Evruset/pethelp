# PRODUCT-UI-PARITY-01 — reconstruction and evidence

Status: **PARTIAL; goal ACTIVE**. Machine implementation and scoped checks are verified below. Portable bounded logs: [index](evidence/PRODUCT-UI-PARITY-01/checks-index.json). Full Owner/Clinic/Vet visual acceptance and project COMPLETE are not claimed. Exact visual differences and missing source contracts remain explicit in the [57-screen matrix](PRODUCT-UI-PARITY-01-MATRIX.md).

Worktree: `/Users/evrusetskiy/work/pethelp-product-uat-01`; branch `agent/product-uat-01`; base HEAD `8dc349810480d253b363a262377494caecaba3a0`. Atlas SHA256 `174bbf020000475775d396fd1e6946dc4365711d2bddf928647733129bdfbffb` verified before edits. Audit and Atlas are evidence under the explicit user request; unavailable facts are never fabricated for visual similarity. No commit, push, merge, deployment, Jira write, reset, schema change, new dependency or applied migration rewrite.

## Changed files and preservation

The complete path inventory is [changed-files.json](evidence/PRODUCT-UI-PARITY-01/changed-files.json); the current uncommitted state is [git-status.txt](evidence/PRODUCT-UI-PARITY-01/git-status.txt). These include pre-existing PRODUCT-UAT-01 work and are not presented as an entirely new diff. Root is the sole production writer; the existing independent reviewer is read-only.

Production changes are in Owner root/auth, shared tokens/primitives, service discovery/catalog/services/availability/review, appointments, pets/diary and sharing; Portal scoped display context, shell, queue, schedule, registry/detail/patient and veterinarian workspace; backend optional scoped workspace metadata, Owner rejection/timezone projection and supported-species catalog metadata. Tests and capture tools are extended in the same worktree. Reports/design/data ledgers and evidence are under `docs/product`.

Original workspace 123 protected files remain byte-identical. All 20 prior authored dirty files are present: 13 unchanged, 7 intentionally extended with the existing implementation preserved. [Preservation evidence](evidence/PRODUCT-UI-PARITY-01/preservation.json). The earlier 73-image PRODUCT-UAT-01 offline gallery and ZIP remain separate. Index is empty; `git diff --check` PASS. No native, provider, human or pilot-clinic evidence is inferred from these machine checks.

## Before / after and composition changes

Before: green/card-heavy interfaces, raw fixture labels and technical scoped identity, clinic-first-only entry, repeated inline queue controls, broad schedule configuration and weak clinical hierarchy. [Before / after Owner, Clinic, Vet](evidence/PRODUCT-UI-PARITY-01/before-after.html), [baseline frames](evidence/PRODUCT-UI-PARITY-01/baseline/) and [initial matrix](evidence/PRODUCT-UI-PARITY-01/matrix-baseline.md) are preserved.

After: blue/white Atlas tokens; real scoped identity; selected-pet and service-first flow; quieter rows and explicit cost/conditions; a single queue decision entry; day-first schedule and disclosed configuration; primary clinical workflow with authorized shared information secondary. No existing clinic photos, logo or SVG system is replaced. Unavailable clinic images, ratings, distance, clinical facts and personal contacts remain absent.

- Owner: compact header; selected pet; nearest booking for that pet; full-width booking action; clinic-first secondary action; four home destinations; actual profile actions. Service rows shorten recognized fixture labels while preserving raw source fields. Availability uses server time and branch timezone, collapses only equivalent display times while retaining the chosen slot/version, and reads actual scoped service cost. Review orders facts, cost, conditions and truth note above sticky submit. Pending uses a neutral clock, compact context, explicit awaiting status and details action; green is reserved for actual confirmation.
- Clinic: exact authorized clinic/address/contact/zone in the header; no Owner-role endpoint reuse. Queue keeps FIFO and server deadlines, with one decision dialog per row and existing locked confirm/decline/alternative/notes/audit handlers. Schedule opens the day view; existing service/staff/hours/publication configuration is disclosed, shifts remain read-only. Registry and patient details use authorized data and timezone; 390px header overlap is repaired.
- Veterinarian: clinical form and real draft/publish flow lead; consent-backed shared data stays secondary. No financial/CRM blocks or generated clinical care content. Future-visit completion is a Product Owner decision, not an arbitrary UI rule.

[Interactive Atlas / actual / pixel-diff gallery](evidence/PRODUCT-UI-PARITY-01/visual-gate/index.html), [actual frames](evidence/PRODUCT-UI-PARITY-01/actual/), [semantic observations and image hashes](evidence/PRODUCT-UI-PARITY-01/semantic-review.json). All 21 PILOT screens have comparable images at requested widths. 65/82 PILOT+TARGET width-pairs are present, with zero dimension mismatches; the remaining 17 are unsupported standalone TARGET surfaces. Reference normalization removes hardware/status/inspector only, with no scaling of actual frames. Pixel diagnostics do not certify composition. Exact visual acceptance remains PARTIAL.

## Data contracts and invariants

Optional workspace display metadata is returned only after exact membership and capability checks in the existing transaction. Client context is fenced by subject, capabilities and exact clinic/location scopes, aborted/reset on identity loss. Old DTO consumers remain compatible. No privileges, auth contract, schema or state transitions are broadened.

Owner decline presentation reads the existing scoped `booking.declined` audit event and retains `RELEASED`; confirmation is never fabricated. Real appointment timezone and allowlisted status timeline are retained. Optional existing detail priceAmount/currency are validated and rendered as informational cost. «От» is shown only when explicit source metadata matches the actual amount. Supported species comes from the existing DB field: null unrestricted, empty list none; incompatible choices are disabled without bypassing Core. Submit rechecks actual service conditions and exact slot/version before the first create; ambiguous retry retains the same command/key and does not refetch a consumed slot.

Absent duration/inclusions/exclusions, account fields, medical facts, diary timezone and route-provider integration are documented in [data gaps](PRODUCT-UI-DATA-GAPS.md). Branch timezone is authoritative; UTC fallback is labelled. No promise of a 15-minute SLA, price equivalence by service code, payment or emergency functionality.

## Checks and results

Counts are separate runs, not an additive total; reused PASS is explicitly identified. Commands run in the relevant package using Node 22.22.2. Captures and tests use retained local synthetic databases only.

| Gate | Result | Evidence / scope |
|---|---|---|
| Baseline | Owner 31 PASS; Portal 7 PASS | Recorded before production edits |
| Owner final | **242 PASS / 0 FAIL**, 32 suites; subsequent details/nav 20 PASS; TypeScript PASS; final SDK57 web export PASS | `/tmp/parity-owner-final-full5.log`, `/tmp/parity-owner-export-final5.log`; Jest `--forceExit` for pre-existing teardown handle; no native claim |
| Final Owner composition | 25 PASS / 0 FAIL; TypeScript PASS | `/tmp/parity-final-composition2.log`; scoped cost, pet context, pending, stale-cost hiding |
| Detail cost/parser | 23 PASS / 0 FAIL; independent review PASS | `/tmp/parity-detail-cost.log`; optional legacy-compatible amount/currency and unavailable cost |
| Backend final build | PASS | `/tmp/parity-backend-final-build.log`; TypeScript build, no database writes |
| Portal production build | PASS | `/tmp/parity-final-portal-build22.log`; latest Portal contrast/times/layout |
| Portal relevant E2E | 80 PASS, 4 rollback skips; reused PASS | `/tmp/parity-portal-final.log`; workspace, queue, patients, registry, veterinarian contracts |
| Portal detail/config batch | 59 PASS, 2 skips, 1 old fixture failure, 7 serial not run | `/tmp/parity-portal-detail-final.log`; manual-window mock mismatch repaired and covered by next row; no claim this whole batch passed |
| Schedule administrator | 13 PASS / 0 FAIL | `/tmp/parity-schedule-admin-final.log`; valid echoed submitted local times and actual free capacity |
| Schedule regression | 11 PASS / 0 FAIL | `/tmp/parity-schedule-regression.log`; day default/ranges/errors/authority/race |
| Queue final | **25 PASS / 0 FAIL** including UTC fallback and Tab/Enter/Escape focus return | `/tmp/parity-queue-focus-final.log`; fresh final Portal build |
| Display metadata parser / branch dates | 11 PASS / 3 PASS | `/tmp/parity-workspace-parser.log`, `/tmp/parity-clinic-time.log`; DST gap and non-Moscow process timezone |
| Read-only truth/projection integration | 11 PASS / 0 FAIL | `/tmp/parity-truth-checks3.log`; selected retained fixture, no resetting integration suite |
| Booking Core units | 18 PASS / 0 FAIL; reused PASS | `/tmp/parity-core-units.log`; policy/catalog/access/source semantics |
| Synthetic clinics | **25/25 PASS**, 0 FAIL; reused PASS | `/tmp/parity-tenants.log`; actual catalog, roles, prices, shifts, slots, capacity; all MVP_V1_MANUAL |
| Actual fixture verifier | 17 PASS / 0 FAIL; reused PASS | `/tmp/parity-synthetic-verifier.log`; foreign-scope denial, ineligible species, same-slot concurrency, UI/API readback |
| Cross-role final | **1 PASS / 0 FAIL** | `/tmp/parity-cross-role-detail-final.log`; alternatives accept/decline, completion, draft/publish, share/revoke, cancellation |
| Supplemental manual/auto | **6 PASS / 0 FAIL**; final changed Owner paths **2 PASS / 0 FAIL** | `/tmp/parity-supplemental-six-final.log`, `/tmp/parity-owner-real-composition.log`; real API persisted configuration/Owner/clinic/vet/diary |
| Browser WCAG | 23 normal states + 19 actual detailed/auth/profile states, zero axe violations; 3 registry widths, zero violations | [normal results](evidence/PRODUCT-UI-PARITY-01/a11y-runtime.json), [registry](evidence/PRODUCT-UI-PARITY-01/journal-layout.json); WCAG2 A/AA, 2.1AA, 2.2AA tags, not complete manual/native certification |
| Controlled UI states | 9 captures plus 4 loading/stale/focus captures, zero overflow/axe violations | [results](evidence/PRODUCT-UI-PARITY-01/ui-states/results.json); 403, offline, 409, long names, Owner 200% zoom; [extra results](evidence/PRODUCT-UI-PARITY-01/ui-states/extra-results.json); TEST_INJECTED, not provider evidence |
| Browser diagnostics | No page errors, console errors or HTTP errors in normal capture | [diagnostics](evidence/PRODUCT-UI-PARITY-01/runtime-diagnostics.json); controlled failure traffic kept separate |
| Patient responsive geometry | 390/768/1440, no header overlap or horizontal overflow | [patient results](evidence/PRODUCT-UI-PARITY-01/patient-layout.json); existing consent fixture only |

Earlier failed assertions are retained, not erased. Obsolete supplemental first-pet/navigation, sharing placement, queue-dialog and default-week expectations were reconciled through the actual UI. The complete retained supplemental product suite now passes **11/11** (`/tmp/parity-supplemental-all-final2.log`); its initial CJS/ESM helper failure remains recorded. Shared fixture sessions use local fixture identities without writing credential artifacts.

Independent TARGET review validated the existing schedule and service inventory, plus diary navigation and publication path. Staff directory works, but full employee/access management remains PARTIAL. The journal remains PARTIAL against the Atlas Today dashboard. Manual free-window publication remains PARTIAL against staff-created Owner booking: these are distinct capabilities. No missing counts, roles, plans or bookings were fabricated.

Review found three additional defects: misleading device-timezone copy, narrow manual datetime fields and nonfocusable overflowing resource/period tables at 200%. The copy now names the branch timezone or explicit UTC fallback; date/time controls use responsive minimum widths; scroll regions have keyboard focus and accessible names. Six focused browser tests pass, including 390/768/1440px geometry and branch-time conversion with a New York browser and Moscow branch (`/tmp/parity-manual-repair-tests.log`). Latest production build passes. Fresh actual-fixture capture: 16/16 states have zero Axe violations and no page overflow; both previously failing scroll regions pass keyboard focus at 200%. Independent review: PASS / NO VETO. Manual datetime widths are 282/270/342px at 390/768/1440px. Evidence: `target-layout.json`, `/tmp/parity-targets-final15.log`. All three vetoes are resolved.

269 parity trace ZIPs were preserved privately outside the repository under `/tmp/product-ui-parity-01-private-traces` with restrictive permissions because they can contain fixture cookies/credentials. [Sanitized disposition](evidence/PRODUCT-UI-PARITY-01/trace-privacy.json). New runs use `--trace=off`; screenshots/metrics contain no exported session/header state.

Final criterion-by-criterion reconciliation: [acceptance audit](evidence/PRODUCT-UI-PARITY-01/acceptance-audit.json). Machine delivery is READY_FOR_HUMAN_REVIEW; full Atlas capability parity remains PARTIAL.

## Remaining acceptance and risks

The scoped keyboard-return defect is fixed and verified in mock regression and actual fixture capture. No verified open P0 data-truth/security defect remains in the exercised paths. This is bounded evidence, not proof that every possible failure state is covered. All 21 implemented PILOT screens now have bounded machine visual/functional contract validation, with explicit data/authority/accessibility deviations. Functioning TARGET review is complete, including the three repaired vetoes. Full Atlas capability parity remains PARTIAL for the named unsupported TARGET scenarios; no reviewer or automated PASS is human approval.

Unresolved Product Owner decision: future-date visit completion. Existing API permits it in the synthetic scenario. Options and chronology/early-care risks are in the data ledger; no arbitrary policy was added. External OTP/IdP, legal consent, native signed/device, human UAT and real-clinic/pilot/go-live gates remain unexecuted. Unsupported standalone TARGETs and CONCEPT/FUTURE/DECISION remain outside delivered capability; staff manual-window publication is not misrepresented as staff-created Owner booking.

Final acceptance reconciliation remains separate from implementation: the gate records bounded PILOT PASS with documented deviations while preserving full Atlas/TARGET PARTIAL. Future-completion policy requires the named Product Owner decision. No unresolved verified implementation veto remains in the exercised paths.

## Local run and reproducibility

Use the existing DBs; do not reset/reseed, enable workers or clear Docker volumes.

```sh
export PATH=/Users/evrusetskiy/.nvm/versions/node/v22.22.2/bin:$PATH
cd /Users/evrusetskiy/work/pethelp-product-uat-01
SYNTHETIC_DATABASE_NAME=synthetic_multiclinic_v4_r_4f809ec21a36 node dev/synthetic-multi-clinic/start.mjs
# Separate terminal:
node dev/product-batch01/start.mjs
```

Main Owner/Portal/backend: localhost:8090 / 127.0.0.1:3320 / 127.0.0.1:3310. Supplemental: 8088 / 3318 / 3308. Local fixture identities are allowlisted by existing tools; sessions are not published. Workers/OCR remain disabled. The guarded `fixture-expiry.mjs` can execute unchanged BookingService.expireHolds once for actually expired, post-baseline clinic25 QA holds; it never forges deadlines or resets the DB.

Capture `states.mjs` first (its QA request is cancelled after capture), then `actual.mjs`, `patient.mjs`, `journal.mjs`; use `PRODUCT_UI_AXE=true` for normal captures. Controlled `ui-states.mjs` is explicitly TEST_INJECTED and intercepts the 409 booking POST. Generate `visual-gate.mjs` then `final-report.mjs`; any changed image hash invalidates its previous semantic evidence. Do not run Next builds while browser tests use `.next`. Do not run old resetting backend integration fixtures against the retained databases.

Latest bounded review: catalog exact scoped price/nearest slot and back context, quiet profile/pets, queue768 readable facts, and draft/published state mapping validated. Owner remaining screens manually compared at375/430; pending, confirmed and alternative facts/actions retain server authority. Proposal header now explicitly distinguishes proposed time from the original confirmed visit. Home has distinct real populated/empty captures and selected navigation. Normal captures wait for progressbar absence; alternative capture waits for Accept and resets inner scroll. Old loading/scrolled frames are not used as completed-state parity proof. The obsolete supplemental visual fixtures have been reconciled and all 11 retained product journeys pass. Full Atlas/TARGET parity and real-world acceptance remain explicitly unclaimed.

## Final reconciliation — existing Clinic Landing

The clinic root route is an existing operational summary, not a separate Atlas screen or the appointment registry. `clinic-journal` (TARGET) supplies the nearest approved Today composition. The existing `/appointments` registry stays separate. Its full TARGET differences are not closed by restyling the homepage.

The homepage now leads with **Сегодня**, the server calendar day in the branch timezone, and the authoritative snapshot generation time. Legacy responses explicitly use UTC. Actual clinic/address/contact/role remain in the scoped shell header. Queue and appointment summaries retain existing facts and actions, with blue as the primary action color. The urgent queue count is labelled “Срок ответа близок или прошёл”; the appointment action count is labelled “Прошедшие приёмы требуют проверки” and may include earlier days. The next appointment includes its actual date and branch-local time. Counts are not presented as arrivals or patients currently with a doctor.

| Block | User task / action | Authoritative source | Utility disposition |
|---|---|---|---|
| Clinic, branch, role and working day | Verify the working location and calendar context | Existing exact-scoped workspace context, effective session, `serverNow` / branch timezone | Kept; no repeated clinic identity inside the main content |
| Waiting requests | Understand pending work and open the existing queue | `QUEUE.waitingCount`, deadline-based `requiresActionCount`, wait bucket and risk | Kept; separate pending and near/past deadline counts; no invented patient previews |
| Appointments | See today’s aggregate, overdue visits needing review, and the next scheduled visit; open registry | Existing `APPOINTMENTS` facts | Kept; accurate labels, date/time/zone; no arrival/room/doctor status inferred |
| Quick destinations | Open schedule, patients, services, specialists or the veterinarian workspace as authorized | Existing effective capabilities and exact scope; patients additionally use the existing server feature flag | Kept/added as short links to existing routes; services/staff hashes open the existing disclosure and focus its heading |
| Unconfigured schedule/quality/personal-summary cards | No independent task, facts or action on the homepage | Existing NOT_CONFIGURED tuple entries | Removed; no filler cards. Actual section routes remain available by RBAC; veterinarian-only explanatory state remains |
| Loading, empty, error, stale and access-loss feedback | Distinguish unavailable data from zero and recover safely | Existing view-state and normalized response handling | Kept; technical refresh may show a labelled stale snapshot; authority loss purges protected facts |

No new backend endpoint, DTO field, statistics rule, role permission, Booking Core transition, consent or medical data was introduced. The existing browser reads remain `GET /api/auth/session` and `GET /api/clinic/:clinicId/locations/:locationId/workspace-home`; the latter uses the existing server-session-only BFF to `GET /v1/clinic/:clinicId/locations/:locationId/workspace-home`. The supplemental states are explicitly TEST_INJECTED on the built UI; they are not claims about actual clinic workloads.

Current checks: production build22 PASS; final workspace/anchor/reflow E2E **13 PASS / 0 FAIL**, including New York browser versus Moscow branch, legacy UTC, snapshot-generation timestamp, stale/403/scope purge, role union, keyboard, Axe and direct services/staff hash focus. Latest built-UI capture: **21 states**, both actual fixture staff roles at390/768/1440, 200% reflow, keyboard, long clinic name, zero/999+ requests, loading and503. All21 have zero WCAG-tagged Axe violations, no external scroll/overlap, and no unexpected diagnostics in normal states. Deliberately cancelled Next prefetch streams and controlled503 responses are recorded separately. Actual shortcut journeys now pass **4/4** for both fixture roles: services/staff open the existing disclosure and focus the exact heading; no unexpected request cancellation, API/document/console error, overflow or external scroll. The two fragment shortcuts use native navigation to the same scoped routes; other actions retain their existing routing. Failed Next RSC-only shortcut runs are retained as repair evidence. No cancellation classifier suppresses non-prefetch failures.

The original 25/25 evidence remains applicable: this slice changes presentation, existing links and focus only; no API/data/authorization contract changed. No resetting verifier or new booking/clinical workflow was executed for this slice. The future-visit completion decision remains unchanged and blocked for the Product Owner.


Final Clinic Landing comparison: [Atlas / Actual / before / diagnostic diff](evidence/PRODUCT-UI-PARITY-01/clinic-landing/index.html), [21 state results](evidence/PRODUCT-UI-PARITY-01/clinic-landing/results.json), [4 actual shortcut journeys](evidence/PRODUCT-UI-PARITY-01/clinic-landing/shortcut-results.json), [paired hashes](evidence/PRODUCT-UI-PARITY-01/clinic-landing/comparison.json). All3comparison pairs have identical dimensions; pixel metrics are diagnostic. Independent read-only source, utility, visual and final journey review: **PASS / NO VETO**, machine evidence only. Clinic Landing: IMPLEMENTED / CONTRACT_VALIDATED. Full PRODUCT-UI-PARITY-01 Atlas capability status stays PARTIAL; no open verified P0/P1 implementation finding in this slice.

Latest portable checks: build22, TypeScript final-types3, final-tests4 (**13PASS/0FAIL**), captures5 (**21states**), shortcuts5 (**4PASS**), landing-gate (**3pairs**, no dimension mismatch). Earlier completed 25-clinic/Core/RBAC/cross-role evidence is reused because this slice changes no API, data, access or state-transition contract. Test counts are separate runs, never added into a fabricated total.

To reproduce only this final slice after starting the existing retained fixture:

```sh
export PATH=/Users/evrusetskiy/.nvm/versions/node/v22.22.2/bin:$PATH
cd /Users/evrusetskiy/work/pethelp-product-uat-01
SYNTHETIC_DATABASE_NAME=synthetic_multiclinic_v4_r_4f809ec21a36 node dev/product-ui-parity-01/clinic-landing.mjs
SYNTHETIC_DATABASE_NAME=synthetic_multiclinic_v4_r_4f809ec21a36 node dev/product-ui-parity-01/clinic-landing.mjs --shortcuts-only
node dev/product-ui-parity-01/landing-gate.mjs
```

Real roles use existing allowlisted staff accounts and database membership. Large/empty/error/long-name/loading workload states are explicitly controlled on the built UI, not persisted changes to clinic data. Browser-chrome/native zoom certification is not claimed; CSS text zoom and200% viewport reflow are separately identified. Native/provider/legal/human/pilot gates remain unexecuted, and future visit completion remains a separate Product Owner decision.
