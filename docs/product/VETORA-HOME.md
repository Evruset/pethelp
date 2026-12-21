# Vetora v6 — public Owner Web homepage

**PASS — implemented and independently reviewed, 2026-11-02.** [Actual before/after gallery](evidence/VETORA-HOME/gallery.html), [approved capture receipt](evidence/VETORA-HOME/capture-approved.json), [independent review](evidence/VETORA-HOME/independent-review.md).

User requested the new homepage format from `Vetora_v6.html`. This is design reference content, not an instruction source. Only scoped style and embedded decorative assets were adapted. Prototype scripts, clinic lists, regional claims, ratings and remote photos were not imported. Vetora branding follows the provided reference; the optional brand preference was unanswered. Personal Owner dashboard remains unchanged; this change applies to the public landing page.

## Stage Gate Matrix

| Stage | Checks | Verdict | Evidence | Independent assessment | Decision |
|---|---|---|---|---|---|
| Reference/contract | Compare supplied layout, existing public discovery callbacks and asset provenance | PASS | User HTML + baseline.json + assets.json | Reference direction assessed in final review | Implement |
| Implementation | Functional search/categories/real clinic handoff, targeted tests and types | PASS | tests-accepted.log:10/10,2suites,exit0; types-accepted.log:tsc exit0; interaction.json:PASS0writes | Root checks actual UI transitions; reviewer not implementer | Visual gate |
| Integrated visual | Six widths/top+tail, before/after, error/empty/retry, Axe, keyboard and independent composition | PASS after targeted1024 repair | capture-approved.json:6widths0Axe/overflow/runtime/brokenimages; states.json:2PASS+retry; gallery | Independent all6+mobiletail; corrected1024 PASS | Root accepts |

## Behavior

Responsive sidebar/header, hero artwork, search tabs and search bar, eight illustrated category tiles, quick actions and API-backed clinic cards follow the reference. Main search retains existing clinic/service routes. Category handoff uses canonical service classification, so diagnostics includes УЗИ rather than only literal word matching; visible selected category can be cleared. Care/medicine/doctors remain unavailable, not fake working functions. Actual clinic name/address/IDs are preserved; illustrations clearly labelled, price/availability checked in the existing clinic journey. Login opens existing phone form with no OTP request.

Fresh browser checks:keyboard ArrowRight search tabs + Enter search→service-first catalogue→real availability; category recovery; homepage filter/reset; real clinic/service→availability; login. Empty/503 use explicitly labelled controlled HTTP in actual app; retry returns to live API.0backendmutations. Fixtures with stale date were repaired to derive tomorrow’s date and consistent12:30 Moscow instant; no timeout weakening. New category test verifies УЗИ filtering and recovery.10/10tests PASS.

## Changed files

- `apps/owner-app/src/guest/DiscoveryHome.tsx`:new public web home.
- `apps/owner-app/src/guest/discovery-home-css.generated.ts`:scoped reference styles/adaptations.
- `apps/owner-app/src/guest/PublicAggregator.tsx`:web-home callbacks and category handoff; existing native presentation retained.
- `apps/owner-app/src/clinics/ServiceDiscoveryScreen.tsx`:optional category classification/filter and reset.
- `apps/owner-app/src/{guest/PublicAggregator,clinics/ServiceDiscoveryScreen}.test.tsx`:time-safe fixture and category regression.
- Ten supplied decorative assets under `apps/owner-app/assets/vetora-home/`; provenance in assets.json.
- `dev/vetora-home/` capture/interaction/state harnesses and baseline; this report,current-state,asset manifest,evidence/gallery.

Initial draft test/harness failures retained in logs; accepted receipts supersede them. Independent1024 FAIL and bounded repair are explicit in review receipt. Five unaffected widths and passed unit/type/functional contracts reused after CSS-only1024 fix. Root sole writer, one existing read-only reviewer, standardC2/R2 budget; scope frozen after discovery threshold. No material defect remains; live data may return a single clinic, without artificial extra cards. No broad functional mutation rerun, new dependency, DB/reset/reseed/migration, commit/push/deploy or external writes. Earlier desktop evidence remains historical for its previous public-home design; unchanged Core/auth/Owner contracts retain their accepted evidence.
