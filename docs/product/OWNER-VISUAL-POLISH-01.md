# OWNER-VISUAL-POLISH-01 — Public aggregator and guest booking

Status: **PARTIAL — implemented and ready for bounded web Product Owner review; visual differences remain explicit.** No final Product Owner acceptance, native-device, provider, Pilot or Go-Live gate is asserted. This continuation preserves the earlier132actual/80reference baseline and existing dirty work; it does not establish a new product baseline.

[Fresh browsable Atlas/Actual gallery](evidence/OWNER-VISUAL-POLISH-01/index.html) · [verification and final git status](evidence/OWNER-VISUAL-POLISH-01/verification.json) · [guest contract/authority](GUEST-BOOKING-CONTRACT.md) · [browser ledger](evidence/OWNER-VISUAL-POLISH-01/browser-results.json) · [real HTTP outcomes](evidence/OWNER-VISUAL-POLISH-01/http-outcomes.json).

## Product behavior and scope

Visitors open useful public Home and follow either clinic-first or service-first discovery without login or a normal pet. Optional login cancellation preserves selection and contact draft. Authenticated owners retain owned pets/private history and the original prefilled booking; a public Explore route does not require selecting a pet. No guest personalized medical facts or account is fabricated.

Guest review collects only name, phone, pet name/species and two explicit acknowledgements against a real clinic/location/service/slot/version. Phone remains unverified. Before submission it refreshes price/species/availability. Same-key uncertain retry first reads the scoped status; double activation has one command in flight. A definite400/429 allows corrected fields and a fresh validation; ambiguous results keep the command frozen. Submission/pending/confirmation/decline/cancellation and provider delivery are separate. “Не сейчас” dismisses registration without changing the request. Receipt revocation removes access without cancellation. No phone-based Owner merge or claimed account-transfer capability.

Backend adds public projections and a discriminated GUEST subject to SAME canonical holds/appointments, with transactional identity/contact, existing locks/capacity/FIFO/idempotency/version/time/audit/outbox and exact clinic authority. Existing Owner authorization is unchanged. Clinic changes only display/parse real guest contact and disable unsupported guest-owned medical/alternative actions; no Clinic/Vet redesign. Additive171979/forward171980 were applied only to disposable databases. No migration already applied was rewritten; no retained QA auth/booking/consent/clinical command ran. The retained QA source supplied only7 read-only SELECT projections for genuine diary/history rendering.

## Source and evidence

Verified final Atlas SHA256 `174bbf020000475775d396fd1e6946dc4365711d2bddf928647733129bdfbffb`; final Owner overrides take priority over its earlier glass layout. `prototype-v50/index.html` remains complementary desktop guidance. Atlas authors mobile Owner compositions only. Wide references place the unchanged390px source inside matching canvas; actual tablet rail/desktop sidebar and columns are explicit adaptive interpretations. New public/guest-only states are **Atlas-derived interpretations**, not invented authored screen IDs. Source images/icons/provenance are retained; absent authoritative clinic/pet photographs, doctor profiles and ratings are not replaced with fabricated facts.

**217 fresh actual frames +96 fresh source frames**,37 screen/state groups.156 `TEST_ISOLATED_BACKEND_VERIFIED`,49 `UI_ONLY`,12 `HISTORICAL_REPLAY`. All normal groups cover390/430/768/1024/1440 and genuine browser zoom200%; loading skeleton has a390px frame only. Browser zoom is verified with extension tabs.setZoom/getZoom2: physical1440×900 becomes CSS720×450, DPR2, visualViewport.scale1. Source zoom comparisons normalize that same canvas at2x, retaining authored mobile width. Screenshot hashes and matching reference existence are checked. All217 latest captures: Axe serious/critical0, outer horizontal overflow0, root scroll0. Screenshot readiness now waits for real raster decoding; capture occurs before Axe.

`UI_ONLY` frames contain a visible label and record controlled network/HTTP rendering; they are not evidence that a backend booking transitioned. `HISTORICAL_REPLAY` is visibly labelled on every diary/result frame. Its untouched genuine OwnerPetService and matching OwnerAppointmentsService projections were obtained with PostgreSQL `default_transaction_read_only=on`; no fake clinical content or unrelated Owner history was substituted. This is visual evidence, not live entitlement/business acceptance. No LIVE_BACKEND_VERIFIED claim is made. Retained baseline screenshots are linked as Before only, never counted as new acceptance.

## Source-bound visual matrix

Every row links through the gallery to matching viewport reference/actual, geometry, class and remaining differences. “Reviewed” means the specified machine/source comparison, not human approval or pixel equality.

| Owner screen / group | Source | Fresh actual / class | Composition and remaining differences |
|---|---|---|---|
| Optional authentication | owner-auth | phone + invalid;6 each / isolated or UI_ONLY | Centered identity→phone→callout→fixed code action; larger controls/demo label/adaptive identity panel. Actual OTP provider delivery is not claimed. |
| Public Home | owner-home, derived |6 / isolated | Useful discovery replaces private pet/next visit; no fabricated personal content. Icons decoded; four destinations and optional account. |
| Authenticated Home | owner-home |6 / isolated | Actual pet, next confirmed visit, booking action and health links. Long real names and confirmed rather than source pending data; desktop columns/sidebar interpreted. |
| Service-first discovery | owner-service |6 / isolated | Real service intent→matching clinics; API-supported choices replace decorative demo specialties. No unsupported doctor selection advertised. |
| Clinic catalog | owner-catalog | list + empty;6 each / isolated | Context/search/identity/address/price/action; compact columns. Real long names, no invented photos/ratings/filters; catalog bounded50. |
| Clinic detail/service | owner-clinic |6 / isolated | Mobile name/address/contact and full-width price below service; desktop clinic sidebar. Duplicate long header removed; actual supported services only. |
| Availability | owner-availability |6 / isolated | Date strip/slot grid/selected summary/sticky Continue. Existing14-day/50-slot limits and server timezone. Keyboard last-slot reachability/selection at200% executed. |
| Authenticated review | owner-review |6 / isolated | Actual pet/clinic/service/slot, informational price/conditions and fixed send. Long values wrap; protected flow preserved. |
| Guest review | owner-review, derived |6 / isolated | Contact/pet/species/acknowledgement form necessarily replaces prefilled facts. Mobile visit summary before form; desktop side summary; internal scrolling required. |
| Owner pending outcome | owner-pending |6 / isolated | Real service-first second-pet Owner POST; amber pending/clock and compact rhythm. Different actual facts; no premature confirmation. |
| Guest pending | owner-pending, derived |6 / isolated | Authoritative submitted/pending with refresh/access and dismissible account invitation. No SMS/email or automatic claim promise. |
| Confirmed outcomes | owner-confirmed / owner-booking | Owner + guest6 each / isolated | Green only after canonical confirmation. Real date/identity/status differ from demo. |
| My Bookings | owner-bookings | active + history;6 each / isolated | Tabs/status groups/date rows retained. Actual long names increase height; no invented service label when DTO omits it. |
| Booking detail | owner-booking |6 / isolated | Actual protected confirmation and timeline/authorized actions. Data differs from source pending; long clinic/address wraps. |
| Pets | owner-pets |6 / isolated | Quiet real pet list; selected styling/fixed Continue is an existing selection step rather than direct source profile list. Add-more action remains more prominent. No fictitious photo/age. |
| Pet profile | owner-pet |6 / isolated | Pet identity→compact sections/facts/real appointments; unsupported allergy/weight/doc facts absent. Fixed booking action is explicit difference. |
| Pet Diary / health history | owner-diary | empty6 isolated + published6 HISTORICAL_REPLAY | Genuine publication chronology with detail action; no invented care plan/PDF. Selected historical pet uses matching genuine historical Owner appointment projection. |
| Published result / Documents | owner-documents |6 / HISTORICAL_REPLAY | Real result/content/context/amendment capability. **Not the Atlas document-management landing**; no fabricated upload/download/document filters. |
| Alternative Slot | owner-alternative | **UNVERIFIED** | No genuine currently valid proposal response located. No proposal or screenshot fabricated. Existing owned flow retained; guest action explicitly unsupported. |
| Errors / edge states | nearest source, derived | remaining groups / explicit class | Invalid contact/species/ack, rate, offline, stale/contention, unavailable clinic, uncertain response, rejection/cancellation, expired session and recovery are separate. Loading skeleton390 only. |

Independent visual review inspected representative390/1440/zoom pairs and five remaining390 screen pairs; material vetoes on blank initial icons and price word-wrapping were repaired and re-reviewed. Root additionally inspected diary/result/detail source pairs. Remaining differences are larger typography/long real data/demo labels, genuine data-bound missing imagery, public/guest interpretation, selection-step interaction and document capability. No material supported-frame veto remains in that bounded review; no blanket VISUAL_PASS is asserted.

## Verification and repair ledger

| Gate | Executed result / evidence |
|---|---|
| Guest canonical integration | **16 distinct cases covered by successful focused runs**, not a fictitious single16/16 run. Initial12PASS; later quota/retention/lifecycle/replay cases PASS. Strengthened quota across two clinic scopes and both cross-kind appointment mismatch directions PASS. Capacity Guest/Owner + Guest/Guest, rollback, idempotency changed payload, mixed FIFO, exact403, manual/automatic events, rejection/cancel, receipt expiry/revoke, anti-abuse and actual redaction covered. |
| Existing Core/Owner/Clinic regression | **42/42 PASS**,3 suites: queue, registry HTTP, Owner bookings/cancellation. Each fixture gets a NEW fully migrated database clone via strict local-only opt-in; append-only protections stay enabled. Initial42 fixture failures from forbidden TRUNCATE are retained as failed attempts, not reclassified.3 additional unaffected policy/semantics/public-controller suites13PASS retained. |
| Owner components |11 affected suites78PASS. Later focused root/route/service set3suites13PASS and Guest screen4PASS after corrective-rate handling. Reconciled latest unique set:12suites/81cases; overlapping reruns are not added twice. Existing tests emit non-failing React act warnings. |
| Portal parser |5PASS including strict GUEST/null pet/unverified contact versus OWNER rules; standalone strict TypeScript compile PASS. |
| Static/build | Current Owner TypeScript, Portal TypeScript, backend build, final Expo production web export PASS. No broad unaffected synthetic/Clinic build repeated. |
| Real isolated browser/HTTP | Both anonymous discovery paths; minimal validation; lost response forwarded exactly once; receipt readback without second create; decline registration; exact protected clinic confirm/reject/cancel; no-store/no phone/holdId lookup; Owner private401/no history auto-link; revoke; authenticated review and both Owner paths; optional auth cancellation/draft continuity; actual server-expired session and public recovery verified. |
| Keyboard / motion / geometry | Owner heading→scroll→fixed action at200%, availability focused time into450px height +Space, Guest pet-field→radio/checkbox Space +fixed action, reduced-motion transition0s.217 Axe/overflow checks above. Native device/virtual keyboard not executed. |
| Independent security | Prior schema/event vetoes fixed; alternative replay bypass repaired (authority+guest check before cached result) and focused Owner retry/Guest409/revoked403 verified. Final bounded source reviews **PASS / NO VETO**; no security/legal/provider/human certification. |
| Preservation | Source/actual hashes and matching refs, prior dirty hashes, git diff--check, zero staged/deletions, same branch/HEAD. No reset/clean/reseed retained data/commit/push/merge/deployment/Jira-Confluence writes. |

Final checks are archived in [checks.json](evidence/OWNER-VISUAL-POLISH-01/checks.json); raw final log excerpts/hashes preserve reproducibility. Browser ledger retains failed harness attempts with explicit resolutions: wrong Owner pending literal after a successful command; old cached-command rate/offline behavior; and missing Space activation. These are not silently renamed PASS. Latest successful cases and repaired screenshots define current gates.

## Named exit gates

| Exit | Status / boundary |
|---|---|
| PUBLIC_HOME | PASS |
| PUBLIC_CLINIC_DISCOVERY | PASS, bounded public inventory |
| PUBLIC_SERVICE_DISCOVERY | PASS, bounded public inventory |
| GUEST_BOOKING_BACKEND | PASS, isolated PostgreSQL |
| GUEST_BOOKING_UI | PASS, actual isolated requests/status + controlled failures clearly separate |
| GUEST_BOOKING_PRIVACY | PASS, bounded machine checks/review |
| GUEST_BOOKING_ANTI_ABUSE | PASS, tested Pilot controls; shared-IP/proxy/retention operations trade-offs in contract |
| BOOKING_CORE_INVARIANTS | PASS, focused guest cases + affected42 regression |
| AUTHENTICATED_OWNER_REGRESSION | PASS, isolated APIs/UI + affected unit/regression; real provider/native not claimed |
| CLINIC_CONFIRMATION_REGRESSION | PASS, actual protected commands/readback + affected regression |
| OWNER_ADAPTIVE_LAYOUT | PASS, specified web widths + actual200% |
| OWNER_ACCESSIBILITY | PASS, bounded automated web/keyboard checks; not device/WCAG certification |
| OWNER_VISUAL_REVIEW | **PARTIAL**, exact source/data/capability/adaptive differences above |
| OWNER_READY_FOR_PO_ACCEPTANCE | **YES — bounded web review**, not final PO acceptance, Pilot Candidate or Go-Live |

No open P0/P1 found in executed scope or independent reviews. The unsupported Alternative/document-management and missing real imagery/doctor facts are TARGET/capability gaps, not fabricated Pilot functionality. Actual notification delivery, native devices, operational production retention/proxy rollout and human visual acceptance remain outside executed evidence. The full every-screen × every-error-state visual cross-product is not claimed; skeleton is390-only and genuine proposal remains UNVERIFIED. Whole-goal COMPLETE is not claimed.

## Reproduce / retained runtime

Worktree `/Users/evrusetskiy/work/pethelp-product-uat-01`; branch `agent/product-uat-01`, HEAD `8dc349810480d253b363a262377494caecaba3a0`. Final git:143 entries =93 tracked modified+50 untracked entries,0staged/0deletions, including all earlier work. [Exact status](evidence/OWNER-VISUAL-POLISH-01/final-git-status.txt). Prior intake71 dirty tracked hashes:53 untouched,18 intentionally updated in scope; new modifications/additions are separately visible in Git. No prior work was reverted.

Current Owner UI: **http://localhost:8098**, API3318, disposable PG55518. Existing fixtures are retained. Start/reuse without creating any fixture or booking:

```sh
cd /Users/evrusetskiy/work/pethelp-product-uat-01
PATH=/Users/evrusetskiy/.nvm/versions/node/v22.22.2/bin:$PATH node dev/owner-visual-polish-01/start.mjs
```

Direct UI-only command:

```sh
PATH=/Users/evrusetskiy/.nvm/versions/node/v22.22.2/bin:$PATH node dev/owner-visual-polish-01/run.mjs apps/owner-app node node_modules/expo/bin/cli start --web --port 8098 --host localhost
```

Do not start a duplicate on an occupied port or rerun fixture/outcome/Owner booking scripts. Their guards intentionally refuse repeat booking runs. `runtime.json` records the existing temporary cluster path; if host restart stops PG, restart that cluster with pg_ctl, never initdb/reseed. Exact test commands and the separate empty regression template are in checks.json/run.mjs; per-test databases are retained for diagnosis. Final production export: `/tmp/owner-visual-polish-web-accepted`. The local launcher and test keys are explicit disposable demo configuration, not deployment instructions or production credentials.
