# DESIGN-SYSTEM-01 — migration and acceptance ledger

Revision 1.0.0 · 2026-10-19 · worktree `pethelp-product-uat-01`, branch `agent/product-uat-01`, retained HEAD `8dc349810480d253b363a262377494caecaba3a0`. Overall delivery **PARTIAL**: integrated representative migration is implemented and machine-verified; full application adoption, complete fresh before coverage and human acceptance are not complete.

[Browse Atlas / Actual](../product/evidence/DESIGN-SYSTEM-01/index.html) · [component runtime checks](../product/evidence/DESIGN-SYSTEM-01/component-checks.json) · [42-state geometry gate](../product/evidence/DESIGN-SYSTEM-01/geometry-gate.json) · [comparison matrix](../product/evidence/DESIGN-SYSTEM-01/comparison.json). Live component references: Next `http://127.0.0.1:8320/design-system/reference`, Expo `http://localhost:8098/(public)/design-system`. Explicit Expo public group avoids ambiguity between protected group routes. No public route grants access to protected Owner content.

## Source conflicts and resolutions

| Conflict | Authority and explicit resolution | Remaining difference |
|---|---|---|
| Historical V50 file calls itself canonical; current PO asks one new active tree | `packages/design-system/tokens.json` version1.0.0 is the sole ACTIVE authority. V50/V51 manifests/tokens/accepted hashes remain unchanged; [compatibility aliases](COMPATIBILITY.json) are additive | Historical wording is reference only, not a second live token authority |
| V50 legacy primary vs final accepted Owner blue | Final verified Atlas and explicit current request use `#2467E8`; adapters generate runtime aliases | Registered legacy literals outside adopted components remain debt |
| Atlas Owner Home assumes account/pet/request; current approved guest-first flow does not | Explicit OWNER-VISUAL-POLISH-01 PO override takes precedence for public entry. Preserve discovery, both journeys and optional auth; never fabricate a guest pet/history | Public Home is a contextual adaptation, not pixel identity with signed-in Home |
| Atlas mobile Owner vs 1920 workspace | Final Owner hierarchy + complementary V50 adaptive evidence; distinct rail/sidebar and constrained task grids | Wide Owner is an implemented adaptive interpretation, not an authored Atlas desktop screen |
| Clinic Home and Vet list lack exact Atlas IDs | Nearest `clinic-journal`; Vet detail uses `clinic-visit` and `clinic-result` | Source relationships are labelled NEAREST, never exact parity |
| Atlas reception/clinic/vet stats, photos, weight, allergies and cabinets vs actual DTO | Backend contracts determine facts/capabilities. Only available facts and authorized actions are shown | Unsupported examples/CRM concepts remain TARGET; no backend capability added |
| 1120 legacy navigation transition vs canonical desktop1024 | New active tablet768/desktop1024; rail and workspace alignment measured at all six sizes | Legacy nested surfaces have not all been migrated |
| Tiny prototype captions vs readability | Caption13/20, label14/22 and body16/24; native text scaling remains enabled | Deliberate density/line-wrap differences |
| Legacy auto-dark palette vs one validated active palette | Active light adapter has explicit specificity; forced-colors uses system colors | Full dark palette adoption is deferred, not claimed tested |

Verified Atlas SHA256: `174bbf020000475775d396fd1e6946dc4365711d2bddf928647733129bdfbffb`. Historical hash fence: `dev/design-system-01/intake.json`, checked by static gate and unchanged V50 contract tests. Current canonical and generated artifacts contain SHA bindings. Screenshot checksums establish provenance, not visual approval.

## Representative integrated adoption

| Surface / implementation | Actual source/data | Changes and verified scope | Status / residual |
|---|---|---|---|
| Public Home / `PublicAggregator.tsx` | Existing public guest entry; no personal facts | Canonical spacing/type/semantic colors; recognizable navigation; guest-first primary clinic discovery + service-first secondary; mobile, tablet and two-column desktop | IMPLEMENTED / 7 fresh actual states; source signed-in composition differs explicitly |
| Clinic catalog / `ClinicCatalogScreen.tsx` | Existing public catalog API | Shared native controls, cards, search, adaptive layout; both journey handoffs retained | IMPLEMENTED / 7 states; unavailable photos/ratings never fabricated |
| Clinic Today / `ClinicWorkspaceHome.tsx` | Existing workspace-home, branch timezone/server clock | Shared refresh button, task widths and two useful fact/action cards; neutral empty copy avoids inferring global absence | IMPLEMENTED / 7 states; clinic-journal is nearest source |
| Clinic Journal / `ClinicBookingJournal.tsx` | Existing workspace, queue, both appointment buckets | Wide task layout, canonical styles; duplicate branch context removed from content heading while shell retains it; FIFO, day navigation, dialogs, states unchanged | IMPLEMENTED / 7 settled production states; static Atlas stats/CRM not copied |
| Vet List / `VeterinarianVisitWorkspace.tsx` | Existing exact-scope branch visits | Constrained wide filters and two-column list, responsive cards, branch context | IMPLEMENTED / 7 states; no fake personal doctor assignment |
| Vet Detail / same component | Existing visit/result/owner-shared resources | Canonical action/status adapter; draft info and published success; clinical textarea error linkage; form/context columns | IMPLEMENTED / 7 states; no extra clinical facts or completion rule changes |

Geometry: each surface at390/430/768/1024/1440/1920 plus **Chrome browser zoom2**, physical1440×900 → CSS720×450/DPR2. Measured main/sidebar alignment and overflow; serious/critical Axe0 in42frames. Six additional genuine zoom2 keyboard tests focus a final content action via Shift+Tab/Tab and assert its centre is visible and unobscured. This is bounded interaction evidence, not a complete native/screen-reader audit.

Fresh before: only Owner Home/Catalog390/1440 (four frames) were captured before token adoption. Clinic/Vet before capture failed at runtime configuration, then migration proceeded; there is **no fresh before** for those surfaces or other widths. Existing historical galleries remain available but are not relabelled as fresh. After:42fresh actuals and source-bound comparisons; source Owner is authored mobile390 retained on a wide canvas, Clinic is authored portal markup without Atlas browser chrome. Source references contain fictional prototype examples; Actual contains actual local test DTOs. No screen receives `VISUAL_PASS` from these machine comparisons.

## Remaining active surfaces and explicit debt

[Route inventory](route-inventory.json) covers source route files, including inline-flow containers; it is not feature/RBAC approval. [Per-file style register](legacy-style-register.json) records every scanned file and remaining matching literal counts. These are **POST_MIGRATION_DEBT_SNAPSHOT_NOT_PRODUCT_APPROVAL**, not an invented zero-hardcode baseline. The addedPaths coverage extension includes existing Portal app routes/layouts only and does not rebaseline previously covered paths. The gate refuses overwriting an existing register with `--record-migration`.

| Surface group | Current adoption | Remaining work / review condition | Accountable owner |
|---|---|---|---|
| Owner auth/session recovery | Shared foundations; previous goal functional/visual evidence retained | Fresh canonical component/state audit before next change | OWNER_NOT_ASSIGNED |
| Owner service discovery, clinic detail, services, availability, review, guest request/receipt | Shared adapters and prior retained implementation; not new full-screen acceptance | Migrate remaining per-file debt and six-size source/state checks on next adoption item; preserve approved guest requirements | OWNER_NOT_ASSIGNED |
| Signed-in Home, bookings/detail, pets/profile, Diary/health history | Shared foundation tokens; previous goal evidence is sticky within its own revision only | Fresh per-surface canonical adoption before FULL_PROJECT_ADOPTION; clinical provenance and disclosure review | OWNER_NOT_ASSIGNED |
| Clinic Queue and request dialogs, appointment detail/registry | Shared CSS/aliases, existing guarded controls; affected journal regressions executed | Component-by-component debt reduction; no new manual registration/arrival/cabinets | OWNER_NOT_ASSIGNED |
| Clinic Schedule/services/staff, Patients/detail, quality | Shared foundations only; existing RBAC preserved | Targeted component and role/geometry review when adopted; scope features remain unchanged | OWNER_NOT_ASSIGNED |
| Vet result/draft/publish/amendment | Shared action/status adapter; affected existing workflow E2E executed | Expanded full-state visual migration remains pending; no clinical logic changes | OWNER_NOT_ASSIGNED |
| Operations/admin/forbidden | Shared foundations only; versioned route inventory | Future explicit role adoption and evidence | OWNER_NOT_ASSIGNED |
| Legacy telemedicine routes and owner_mobile | Isolated legacy references, not revived as MVP capabilities | Scope Freeze applies; no implementation in this goal | OWNER_NOT_ASSIGNED |
| Dark theme, native VoiceOver/TalkBack and physical devices | Not accepted/executed in this goal | Dedicated actual runtime checks; never infer from web Axe | OWNER_NOT_ASSIGNED |

LEGACY-STYLE-01: retain unrelated current role styles to avoid unsafe wholesale rewrite. Introduced active version1.0.0; approval state DOCUMENTED_TECHNICAL_DEBT_NOT_PRODUCT_APPROVAL; review on next surface edit, component revision, or contrast/geometry defect. No exception permits auth/state/medical-provenance changes. See DESIGN-GOVERNANCE for compatibility/deprecation/rollback procedure.

## Gates and practical limits

- `node --test dev/design-system-01/gate.test.mjs scripts/v50-design-token-contract.test.mjs`: canonical/generation/contrast/history and negative Owner/Portal route style probes. Static scan covers hex and a bounded set of numeric JS styles, **not every CSS or rgba expression**. Atlas source path is local; portable CI wiring is not claimed.
- `node dev/design-system-01/evidence-gate.mjs`: fail on missing/duplicate42states, stale image hashes, serious/critical Axe, outer overflow, invalid zoom geometry or sidebar overlap. Component runtime checks are required. These checks do not prove user comprehension.
- `node dev/design-system-01/interactions.mjs`: real web/Expo references, unique/error-linked fields, tabs, hidden/empty/busy modal focus, programmatic focus containment, sheet return, radio Space, six web sizes, forced colors and reduced motion. Native AT remains NOT_VERIFIED.
- Focused Owner tests; Portal workspace/journal/visit mock E2E and clinical completion/result mock E2E. Real evidence capture forwards only GET/OPTIONS; synthetic mock commands are not real booking/clinical execution. No API/schema/auth implementation change in this goal; previous backend/concurrency/security gates are REUSED_STICKY_PASS, not rerun claims.
- Independent read-only review: initial two P2 vetoes (modal focus and incomplete style scan) repaired, then scoped source **PASS / NO VETO**. This does not establish human visual acceptance.

Retained API3310 queue/registry has schema/projection drift against earlier retained data. It was not migrated/reseeded. Clinic actuals use the already existing isolated API3318 fixture; Vet actuals use retained read-only access. This environment limitation is not hidden as a live-clinic PASS.

## Exit fields

| Field | Result / boundary |
|---|---|
| DESIGN_TOKENS_CANONICAL | PASS — one active contract; historical hashes preserved |
| CROSS_PLATFORM_ADAPTERS | PASS — generated TS/CSS consistency and actual Expo/Next integration |
| CORE_COMPONENT_CONTRACTS | PASS for representative runtime core; remaining per-surface legacy adoption explicitly tracked, not every active control certified |
| RESPONSIVE_LAYOUT_CONTRACTS | PASS in six representative surfaces /42states and six genuine zoom keyboard cases; full project remains PARTIAL |
| TRUST_SAFETY_PATTERNS | PASS contract + affected mock transaction/clinical regressions; no new business state |
| CONTENT_DESIGN_CONTRACT | PASS operational glossary, safe empty/error/status copy and bounded new-copy gate |
| CLINICAL_INFORMATION_CONTRACT | PASS provenance/publication contract + affected existing workflow E2E; not medical approval |
| REPRESENTATIVE_OWNER_ADOPTION | PASS within two public screens; authenticated/source differences and missing before widths documented |
| REPRESENTATIVE_CLINIC_ADOPTION | PASS within Today/Journal; no exact Home Atlas screen; fresh before absent |
| REPRESENTATIVE_VET_ADOPTION | PASS within branch list/detail; nearest sources; fresh before absent |
| AUTOMATED_DESIGN_GATES | PASS in bounded local enforcement; not portable full-CSS or whole-project accessibility certification |
| UX_METRICS_CONTRACT | PASS — defined events/denominators/privacy/gaps; instrumentation/baselines not invented |
| DESIGN_GOVERNANCE | PASS contract; missing human role assignments explicit |
| HUMAN_UX_RESEARCH | NOT_VERIFIED — no participants |
| PRODUCT_OWNER_VISUAL_ACCEPTANCE | PENDING — explicit approval required |
| FULL_PROJECT_ADOPTION | PARTIAL — remaining inventory above |
| NATIVE_ACCESSIBILITY | NOT_VERIFIED — web execution only |
| FRESH_BEFORE_AFTER_COVERAGE | PARTIAL — four fresh Owner before frames, no fresh Clinic/Vet before |

No verified open P0/P1 found in executed bounds. No COMPLETE, real clinic, legal/provider, Pilot Candidate or Go-Live claim. No commit/push/merge/deploy/Jira writes or retained-data reset/reseed. Continue only explicitly scoped remaining migration, not a restart of restoration.

## Launch and reproduce

From this worktree (Node22 on PATH), reuse existing API/Metro runtime; never rerun fixture/outcome commands:

```sh
PATH=/Users/evrusetskiy/.nvm/versions/node/v22.22.2/bin:$PATH node dev/owner-visual-polish-01/start.mjs
```

Owner UI: `http://localhost:8098`. Current production Portal references use `DESIGN_SYSTEM_PRODUCTION=1 node dev/design-system-01/portal.mjs` (8320, retained API) and `DESIGN_SYSTEM_PRODUCTION=1 node dev/design-system-01/portal-isolated.mjs` (8321, existing isolated API), after `VETHELP_NEXT_DIST_DIR=.next-design-system-production npm --prefix apps/clinic-portal run build`. Stop only these task servers before rebuilding their shared output; never build into a directory while its test server is serving. The scripts default to webpack dev if production mode is absent. Existing user3310/8090 processes remain untouched.

## UX-EXPERIENCE-02 continuation — 2026-10-19

**PARTIAL.** Canonical1.0.0, generated adapters and historical V50 evidence remain unchanged. [Implementation](../product/UX-EXPERIENCE-02.md), [acceptance gates](../product/UX-EXPERIENCE-02-ACCEPTANCE.md), [before/Atlas/Actual gallery](../product/evidence/UX-EXPERIENCE-02/index.html), [checks](../product/evidence/UX-EXPERIENCE-02/checks.json). This is an additive Owner journey refinement, not a second migration baseline.

- Migrated Owner public/auth Home hierarchy, query transfer, both discovery paths, informational service prices/composition, grouped actual availability, compact pet selection, grouped Profile, review/result microcopy. Additive shared Card semantics and real web radio keyboard activation; no API/Core/RBAC/clinical changes.
- Fresh144 Actual (18 representative states×seven widths390/430/768/1024/1440/1920/2048 +actual Chrome zoom2),18 Before,72 Owner Atlas frames. Serious/critical Axe0, outeroverflow0. All requested widths now captured: RESPONSIVE_COMPOSITION=PASS within representative states; no whole-project claim. Existing role sources reused with explicit SHA/source limits plus fresh2048 authored sources; no blanket VISUAL_PASS.
- Focused74 initial/51 final affected tests PASS (overlapping),7canonical gates PASS, Owner TypeScript/export PASS,7read-only browser interaction checks PASS; final independent scoped review NO VETO. Scoped lint BASELINE_FAILURE:2pre-existing effect errors reproduced in exact before source;7warnings. Portal34+13/build/types REUSED_STICKY_PASS.
- Real isolated two Guest201 and initially one Owner201, plus exactly one later user-authorized Owner201. Guest contexts resumed from actual saved bootstrap responses, so uninterrupted REAL_GUEST_BOOKING_E2E=NOT_VERIFIED. After explicit scope approval, normal expiry33records retained and one fresh actual Ownercreate201→soleFIFO Clinicconfirm200→OwnerCONFIRMED UI/API completed: REAL_BOOKING_STATUS_E2E=PASS. Two expiryHTTPattempts (wrong path no state change, correct canonicalexecution once); no bypass/reseed. Eight extra1440 execution frames/source pairs; [gallery](../product/evidence/UX-EXPERIENCE-02/approved-index.html).
- HUMAN_USABILITY_RESEARCH/NATIVE_ACCESSIBILITY=NOT_VERIFIED; PRODUCT_OWNER_VISUAL_ACCEPTANCE=PENDING; FULL_PRODUCT_UX_ADOPTION=PARTIAL. No newly verified openP0/P1 in executed scope; P2 includes generic fast-autofill429 recovery and remaining visual/state coverage. Accountable owner/sign-off debts from the preceding ledger remain open.

## UX-EXPERIENCE-02C — 2026-10-20

Bounded web booking/queue adoption PASS; full project adoption remains PARTIAL. Guest review/authoritative receipt, Owner detail disclosure and Clinic queue deadline/context use existing canonical1.0.0 adapters and detail rail; no token tree changed. Seven-width current-state captures and genuine200% zoom/320reflow/keyboard path pass with seriouscriticalAxe0/outeroverflow0. [Report](../product/UX-EXPERIENCE-02C.md), [acceptance](../product/UX-EXPERIENCE-02C-ACCEPTANCE.md). Human/native/PO/production gates remain separate. One unchanged receipt-effect lint error is baseline debt.

## UX-EXPERIENCE-03 — 2026-10-20

READY_FOR_HUMAN_REVIEW for bounded Clinic/Vet/Owner adoption, full project remains PARTIAL. [Report](../product/UX-EXPERIENCE-03.md), [acceptance](../product/UX-EXPERIENCE-03-ACCEPTANCE.md). Canonical1.0.0 unchanged: contextual publication uses canonical Dialog, dirty drafts fenced, full clinic-day scheduling, explicit publication provenance, clinical detail stacks below1024px after specificity repair.56current responsive frames /7widths +actual3rolezoom200/320reflow;0seriouscriticalAxe/outeroverflow. Seven canonical tests PASS;02C new review spacing and queue inline literals repaired using existing adapters/classes. Existing historical static-gates bytes match retained02evidence; no historical screenshots replaced. Human/native/production/PO gates remain separate. Patient registry/files/assignment gaps are explicit, not secretly enabled.

## Clinical workflow isolated integration · 2026-10-21

[CLINICAL-WORKFLOW-IMPLEMENTATION-01](../product/CLINICAL-WORKFLOW-IMPLEMENTATION-01.md) adds actual Clinic assignment/oversight, Vet patient/start/in-consultation draft/terminal/publication and Owner authoritative status projections using existing canonical tokens/components. No second design system, new logo/assets, fabricated clinical facts, publication SLA or full MIS. Old above statements that personal assignment/draft-before-completion are unavailable remain historical; only the admitted synthetic target now supports them.

Fresh [gallery](../product/evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/index.html): eight affected screens × seven widths390/430/768/1024/1440/1920/2048 =56 unique cases, no outer overflow after layout settlement, Axe serious/critical0. Real Chrome200% zoom for vet published/Owner appointments and visible keyboard focus. Real network loss,409, acknowledgement/handoff and incomplete controls tested; local unsaved text retained and stale publication blocked. Static canonical gate PASS/3subtests; existing registered styling debt remains. Evidence is ISOLATED_BACKEND_VERIFIED; it is not human visual acceptance, native accessibility certification or full application migration. Clinical publication confirmation uses an inline group with explicit patient context; canonical booking modal is retained. Broader modal/screen-reader/native-device audits remain unverified.


## 01A containment UI — 2026-10-21 · PARTIAL

New ClinicalIncidentPanel reuses Button; separates report from report-and-restrict and renders safe metadata only. ClinicalWorkflowPanel adds restricted read-only state. Owner diary adds neutral availability message and revalidation. Existing primitives reused. TypeScript PASS; Owner component tests FAIL; no Chrome/keyboard/Axe/width screenshots or visual approval. No design-system acceptance claimed. See docs/product/CLINICAL-SAFETY-IMPLEMENTATION-01A-ACCEPTANCE.md.


### 01A separate repair stage — 2026-10-21 · PARTIAL

Owner browser API guards/parser compatibility fixed; warmed-query revalidation test added.14 focused Owner tests PASS; both UI TypeScript PASS. Chrome attempted but unsuccessful fixture/navigation; no responsive/Axe/keyboard acceptance or gallery. Known mutation-denial local-content cleanup remains MEDIUM; no design approval. See docs/product/CLINICAL-SAFETY-01A-REPAIR-AND-VERIFY.md.
