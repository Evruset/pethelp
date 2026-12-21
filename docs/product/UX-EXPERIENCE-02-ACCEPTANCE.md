# UX-EXPERIENCE-02 acceptance matrix

**PARTIAL.** [Report](UX-EXPERIENCE-02.md) · [gallery](evidence/UX-EXPERIENCE-02/index.html) · [144 exact comparison rows](evidence/UX-EXPERIENCE-02/comparison.json). Machine evidence never implies human acceptance.

## Screen acceptance

Every listed Actual surface has390/430/768/1024/1440/1920/2048 +genuine200% browser zoom; all144 states have serious/critical Axe0 and outeroverflow0. Before exists only where marked390/1440; absent frames are not reconstructed from newer code. Source references may be nearest/contextual, not pixel-parity targets.

| Actual capture id | User task, authoritative data, main action | Source and meaningful change | Before / status |
|---|---|---|---|
| public-home | Find care; public query→clinic or service route | owner-home nearest signed-in composition; guest hierarchy and optional account | fresh2 / IMPLEMENTED_VERIFIED |
| owner-home | Next confirmed visit, separate pending request, discovery and pet context; existing Owner appointments/pets | owner-home; explicit confirmed/pending separation and no forced pet creation for browse | fresh2 / IMPLEMENTED_VERIFIED |
| clinic-first-entry | Browse actual public clinics before choosing a service | owner-catalog; real unfiltered clinic-first route | absent / IMPLEMENTED_VERIFIED |
| clinic-first | Compare branches AFTER service choice, existing intent/offer IDs | owner-catalog; capture id is legacy filename, actual meaning is service-clinics | fresh2 / IMPLEMENTED_VERIFIED |
| service-first | Find a service with known composition or separately scoped unknown offers | owner-service; unknown offers not asserted equivalent; real branch context | fresh2 / IMPLEMENTED_VERIFIED |
| service-selection | Select service and understand informational price/conditions, then Continue | owner-clinic; clearer price and CTA priority, quiet refresh | fresh2 / IMPLEMENTED_VERIFIED |
| availability | Choose clinic-local day/time, all actual slots remain reachable | owner-availability; night/morning/day/evening accordion, correct server-local dates | fresh2 / IMPLEMENTED_VERIFIED |
| selected-time | Recognize exact selection, check summary, continue after existing fresh read | owner-availability; exact slot/version draft retained backwards, invalidated when incompatible | fresh2 / IMPLEMENTED_VERIFIED |
| pet-selection | Select a real owned pet; add is secondary; Continue disabled until valid | owner-pets; balanced compact cards, visible primary and selected semantics | fresh2 / IMPLEMENTED_VERIFIED |
| pet-selected | Continue with exactly one selected existing pet | owner-pets; no profile creation in guest flow | absent / IMPLEMENTED_VERIFIED |
| guest-form | Minimum existing contracted contact/pet fields and acknowledgements; send request | owner-review nearest; existing guest contract retained | absent / IMPLEMENTED_VERIFIED for UI and real resumed API commands |
| booking-review | Check actual pet/service/branch/slot/price, send guarded command; back edits retain context | owner-review; human-readable uncertainty/confirmation wording | absent / IMPLEMENTED_VERIFIED |
| pending-result | Understand real pending outcome, review by scoped receipt | owner-pending; live isolated read, amber status, no fake confirmation | absent / IMPLEMENTED_VERIFIED; bootstrap resume disclosed |
| profile | Pets/bookings, medical access, session/logout; supported callbacks only | owner-profile; meaningful groups, secondary logout, correct return origin/error state | fresh2 / IMPLEMENTED_VERIFIED |
| clinic-home | Staff priorities from existing workspace facts | nearest clinic-journal; fresh compatibility review, no new Clinic redesign | absent / VERIFIED_REUSED_IMPLEMENTATION |
| clinic-journal | Day/globalFIFO/request and appointment operations | nearest clinic-journal; live existing guards/context; earlier expired-head outcome fenced; newly authorized real confirm→Owner outcome verified | absent / VERIFIED_UI; REAL_FOLLOW_THROUGH_PASS |
| vet-list | Recognize authorized branch visits | nearest clinic-journal; no fake personal assignment | absent / VERIFIED_REUSED_IMPLEMENTATION |
| vet-detail | Correct patient/time, source/publication context and safe operations | clinic-visit, complementary clinic-result | absent / VERIFIED_REUSED_IMPLEMENTATION |

## Heuristic review — Codex, not participant research

| Principle / observed defect | Observable repair and evidence | Limit |
|---|---|---|
| Task hierarchy and purposeful space | Distinct confirmed/pending/discovery and pet context; compact purposeful groups after sidebar; all seven widths | Dynamic data may legitimately leave whitespace; no filler |
| One main action | Continue/send in fixed action region; Add/refresh/logout quiet; duplicate result-detail action removed | Full project not all migrated |
| Recognition and control | Same service/slot survives backwards; new service in same branch clears incompatible draft; explicit profile-origin return regression | Cross-service scenario component-tested with test data; fixture has limited actual service choices |
| Clear price and uncertainty | Informational amount prominent; conditions or missing-info label; pending is never confirmation; unknown response uses same request | No final-price guarantee or invented terms |
| Accessible selection | Actual Space/Enter radio support, pressed dates, expanded periods, focus visibility, actualzoom2/fixed CTA, forced colors and reduced motion | Native AT NOT_VERIFIED |
| Trustworthy information | API timezone/server dates, preserved01:00 slot, clinical provenance and exact scopes | Backend projection/fixture limitations stay explicit |
| Value before registration | Real public both paths; no OTP/account/permanent pet for guest create | Resumed context-based E2E disclosed below |

## Named gates

| Gate | Result / evidence boundary |
|---|---|
| OWNER_HOME_TASK_HIERARCHY | PASS — public/authenticated and true pending/confirmed distinction |
| CLINIC_DISCOVERY_UX | PASS — both paths and query transfer |
| SERVICE_DISCOVERY_UX | PASS — composition/identity/conditions grouping and unknown-offer isolation |
| AVAILABILITY_SELECTION_UX | PASS — returned local slots, group disclosure, exact selection and refresh guards |
| PET_SELECTION_UX | PASS — selection, primary/secondary priority and no guest pet-profile wall |
| PROFILE_INFORMATION_ARCHITECTURE | PASS — implemented sections, error and correct back context |
| BOOKING_REVIEW_UX | PASS — actual context, editable-back continuity, clear command/result |
| BOOKING_STATUS_TRUTHFULNESS | PASS — authoritative pending/unknown/confirmed mapping retained; capture-time pending and newly authorized CONFIRMED proved |
| RESPONSIVE_COMPOSITION | PASS within18 representative states/144screenshots at all seven requested widths and real200% zoom; whole project PARTIAL |
| PRIMARY_SECONDARY_ACTION_HIERARCHY | PASS within migrated tasks |
| DESIGN_SYSTEM_CONFORMANCE | PASS canonical/adapters/new-style gate; unchanged registered legacy debt remains |
| FOCUSED_ACCESSIBILITY | PASS scoped web tests; not native/full-state AT certification |
| FOCUSED_REGRESSION | PASS focused tests/TypeScript/export; lint baseline errors separately recorded, not hidden |
| CLINIC_UX_CONSISTENCY | PASS representative composition/guard review and newly authorized real follow-through |
| VET_UX_CONSISTENCY | PASS representative Clinic/Vet read-only evidence; no clinical authority change |
| REAL_GUEST_BOOKING_E2E | NOT_VERIFIED for uninterrupted fresh-context E2E. Two real initial context issuances, two real resumed canonical201 and real pending GET are PASS as explicitly classified composite evidence; bootstrap restore was replayed from genuine saved responses. |
| REAL_BOOKING_STATUS_E2E | PASS — authorized normal expiry33rows preserved; one fresh Ownercreate201→exactFIFO Clinicconfirm200→Owner refreshed and fresh-session CONFIRMED; eight actual execution frames |
| HUMAN_USABILITY_RESEARCH | NOT_VERIFIED — no participants |
| PRODUCT_OWNER_VISUAL_ACCEPTANCE | PENDING — no explicit approval inferred |
| FULL_PRODUCT_UX_ADOPTION | PARTIAL — named representative scope, not whole product |
| NATIVE_ACCESSIBILITY | NOT_VERIFIED — web runtime only |
| SCOPED_LINT | BASELINE_FAILURE — same two pre-existing effect errors proven against saved before source; no rule suppression |

## Open issues

P0/P1: none newly verified in executed UI scope. P2/coverage: generic429 for very fast guest autofill and incomplete uninterrupted fresh-context E2E; expanded state/AT/native coverage; remaining legacy styling. The earlier FIFO fixture blocker is resolved by explicit user-authorized canonical expiry and one fresh scenario; business FIFO/confirmation/future-visit rules remain unchanged. Human visual approval and research remain separate.

## Four-dimension outcomes

A=task clarity, B=interaction correctness, C=visual composition within the captured web states, D=actual human validation. A/C are Codex heuristic findings supported by source/Actual evidence; B combines listed focused tests and executed journeys, not a full state-space claim. PASS here is not human visual acceptance. Overall remains PARTIAL because D and named integrated gates are open.

| Screen/state | A | B | C | D | Overall |
|---|---|---|---|---|---|
| public-home | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| clinic-first | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| service-selection | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| guest-form | PASS | PARTIAL | PASS | NOT_VERIFIED | PARTIAL |
| profile | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| service-first | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| availability | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| selected-time | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| owner-home | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| booking-review | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| pet-selection | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| pet-selected | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| clinic-first-entry | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| pending-result | PASS | PARTIAL | PASS | NOT_VERIFIED | PARTIAL |
| clinic-home | PASS | PARTIAL | PASS | NOT_VERIFIED | PARTIAL |
| clinic-journal | PASS | PASS | PASS | NOT_VERIFIED | PARTIAL |
| vet-list | PASS | PARTIAL | PASS | NOT_VERIFIED | PARTIAL |
| vet-detail | PASS | PARTIAL | PASS | NOT_VERIFIED | PARTIAL |

Guest B is PARTIAL because actual commands/readback succeeded only after genuine-context bootstrap resumption. Clinic journal B now passes for the newly authorized actual confirmation→Owner scenario; initial fenced evidence is retained as history. Broader role/state coverage is not inferred. Vet B is bounded read-only plus sticky affected tests; current-task real clinical writes were intentionally not exercised. Width2048 is now captured for every row; full-state errors/native/AT remain outside this measured composition gate.

## Approved continuation evidence

[Eight source-bound real-flow1440 comparisons](evidence/UX-EXPERIENCE-02/approved-index.html), [SQL/API readback](evidence/UX-EXPERIENCE-02/approved-final-readback.json). Scope approval is explicit for expiry33existingrecords and one new scenario; human/visual approval remains PENDING. Historical144matrix screenshots retain the state at capture time; no old pending result is presented as a new live pending state after expiry.
