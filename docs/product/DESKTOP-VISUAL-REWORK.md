# VETHELP — Desktop Visual Rework

**COMPLETE — Gates 0–5 PASS (machine implementation and visual acceptance, 2026-10-31).** Root accepts the final result. Human UAT/real-device sign-off remains separate. Owner Web only; accepted Booking Core, OTP/session, database and dirty changes preserved.

[Actual before/after gallery](evidence/DESKTOP-VISUAL-REWORK/gallery.html) · [Evidence manifest and source hashes](evidence/DESKTOP-VISUAL-REWORK/manifest.json) · [Changed files](evidence/DESKTOP-VISUAL-REWORK/changed-files.md) · [Visual defect register](evidence/DESKTOP-VISUAL-REWORK/visual-defects.json) · [Design tokens](DESKTOP-VISUAL-REWORK-TOKENS.md)

## Stage Gate Matrix

All evidence links below are relative to [the evidence directory](evidence/DESKTOP-VISUAL-REWORK/).

| Stage | Mandatory checks | Verdict | Evidence | Independent assessment | Transition decision |
|---|---|---|---|---|---|
| 0 Inventory | 18 states ×6 widths, original references and screen-bound defect register | PASS reused | `before/capture.json`:108 actual baseline frames | Original composition defects recorded | Accepted; advance1 |
| 1 Shared system | Tokens, primitives, canonical icons, control sizes, contrast and command fencing | PASS reused | `stage1-supported-test.log`:3/3; types exit0; prior actual component frames | Palette/icon/affordance repair PASS | Accepted; advance2 |
| 2 Desktop composition | Layout, regression tests, six widths, no runtime/overflow defects | PASS reused, explicitly accepted by user | `stage2-repair-tests.log`:58/58; types exit0; `stage2-repair/capture.json`:108 frames,0 runtime/overflow | Seven desktop+one mobile frames composition PASS | Supersedes earlier FAIL reports; advance3 |
| 3 Images/content | Source/association, species fallback, category art, responsive crop/loading/fallback, affected tests | PASS after two bounded repairs | `stage3-repair`:48 frames with catalogue replaced by `stage3-catalog-repair`:6 frames; tests41/41 +3/3, catalogue17/17 after repair; types exit0; provenance manifest | [G3 review](evidence/DESKTOP-VISUAL-REWORK/stage3-independent-review.md):initial mislabeled frame and mobile overlap repaired; final PASS | Root accepts; advance4 |
| 4 Russian UI/content | Actual18 states, loading/error/empty/cancelled/phone validation, a11y copy, no raw IDs, authoritative statuses | PASS | `stage4`:18 frames; settled availability replacement;3 supplemental states; `stage4-language-audit.json`:18+3 PASS rows; unchanged status tests reused | [G4 review](evidence/DESKTOP-VISUAL-REWORK/stage4-independent-review.md):all18 texts+3 supplemental+8 frames PASS | Root accepts; advance5 |
| 5 Integrated visual acceptance | All widths, before/after, desktop composition, scroll tails, keyboard/hover/focus, Axe, image/runtime/overflow and affected booking UI | PASS | `final/capture.json`:108/108,24 tails+24 full-scroll composites; `final-checks.json`:PASS; keyboard journey/hover/gallery PASS; discovery tests9/9; diff-check exit0 | [G5 review](evidence/DESKTOP-VISUAL-REWORK/stage5-independent-review.md):8 actual frames including desktop and mobile tails, no material visual defects | Root accepts; COMPLETE |

## Result and changed behavior

Accepted G2 composition is retained: capped side panels, contextual actions, dense service/time selection, single-result catalogue using actual service/price/availability data. G3 adds original repo-native SVG illustrations and PNG native adapters: species-aware pet identities, consistent Home/Auth artwork, explicit clinic fallback and five category icons within the canonical registry. No verified associated photographs are present in the current DTOs/assets, so no real clinic is assigned an unrelated stock photo. The visible clinic caption is «Фото филиала пока нет». Supplied pet photographs have error fallback; that behavior is covered by a rendered component test. Artwork/source hashes are recorded.

G4 found no required production translation changes. The actual Russian interface and accessibility labels were inspected, including non-happy-path states. API presentation/status meaning and user names were preserved. `Питомец inline checkout` is fixture data, not an untranslated UI label.

## Checks and exact results

- `npm --prefix apps/owner-app test -- --runTestsByPath src/home/OwnerHome.test.tsx src/clinics/ClinicCatalogScreen.test.tsx src/clinics/ClinicServiceScreen.test.tsx src/booking/BookingReviewScreen.test.tsx`:4 suites,41/41 PASS,exit0 (`stage3-tests.log`).
- `... src/ui/OwnerArtwork.test.tsx`:1 suite,3/3 PASS,exit0; failed-photo fallback, clinic illustration disclosure and category matching (`stage3-artwork-tests.log`).
- After mobile catalogue repair, only `src/clinics/ClinicCatalogScreen.test.tsx` repeated:17/17 PASS,exit0. Typecheck `tsc --noEmit`:PASS,exit0 (`stage3-catalog-repair-*.log`). No production changes after this receipt.
- `... src/guest/PublicAggregator.test.tsx src/clinics/ServiceDiscoveryScreen.test.tsx`:2 suites,9/9 PASS,exit0 (`final-discovery-tests.log`). Previously accepted58/58 G2 tests reused for unchanged status/availability/detail contracts; no Core/backend suite repeated.
- `language-audit.mjs`:PASS18 main+3 supplemental rows,exit0. The supplemental capture harness itself remains **FAIL** on a fourth optional delayed-catalogue scenario: its loader did not become observable. Three completed frames remain valid; required loading inspection uses the separately captured actual Availability loading frame. This failed optional attempt is not represented as a passed test.
- `capture.mjs final`:PASS18states×390/430/768/1024/1440/1920=108 top/full-page frames;24 tail frames and24 full-scroll content composites. Zero broken art images, document overflow and unexpected runtime issues; Axe serious/critical0. All108 frames include keyboard-visible focus evidence. Native image fallback test and actual browser decoding/fit/size metadata supplement visual crop review.
- `keyboard-journey.mjs`:PASS. Actual Space selection of service/time and Enter progression to Owner checkout; Guest service-first catalogue preserves its offer and progresses to selected time without login. Zero writes/blocked mutation attempts. No request submitted; guest checkout bootstrap deliberately not invoked. Existing immutable functional booking receipts provide the backend baseline; fresh checks cover affected presentation transitions.
- `hover-check.mjs`:PASS actual button brightness0.97 on hover. `navigation-label-geometry.json`:PASS;16 heuristic scrollWidth candidates are the same fully visible compact-rail label at768px, no ancestor clips its glyphs. No unresolved label truncation.
- `git diff --check -- apps/owner-app docs/assets-manifest.md`:exit0. Gallery browser smoke:18 screens,6 widths,before/after images and tail/content links PASS.

## Evidence limits and remaining nonblocking defects

Final screenshots are the actual Expo application, not a replacement HTML prototype. Pending uses an explicitly labelled recorded response projection; empty/error cases use controlled HTTP fixtures. Neither is live backend status proof. Full-page top/tail retain fixed chrome; full-scroll composites join actual scroll viewport pixels without redrawing UI. All capture routes allow only GET/OPTIONS. No reset, reseed, migrations, real booking mutation, OTP request, added dependency, commit/push/merge/deploy or Jira/Confluence write.

No material visual blocker remains. P2 register items: generous Availability spacing, featured-clinic card height, technical cancellation wording, broad API cancellation description, empty catalogue section heading and low-emphasis phone error. The API description is not rewritten editorially. Axe reports48 repeated moderate `region` findings around content outside landmarks; serious/critical0. These are disclosed rather than hidden or equated with overflow checks. Human/real-device UAT is not claimed.

## Orchestration efficiency

Continuation reused accepted G0–2, baselines, runtime, capture harness and one read-only reviewer; Root was the sole writer. Two bounded G3 repair cycles: evidence route integrity, then demonstrated mobile overlap. No third production repair. Only catalogue checks repeated after its contract changed; green unchanged status/Core/backend evidence reused. Extra discovery tests fill affected public/category coverage. Inefficiency: an update during initial capture contaminated one route and required replacement; a supplemental loading fixture failed. Both are retained in evidence. Gates passed sequentially, independent reviews did not replace executable checks.

[Superseded G2 checkpoint history](evidence/DESKTOP-VISUAL-REWORK/stage2-history.md) remains historical evidence and is not current acceptance authority.
