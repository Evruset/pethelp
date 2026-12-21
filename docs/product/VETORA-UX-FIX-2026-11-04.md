# Vetora UX fixes — 2026-11-04

Machine status: READY_FOR_HUMAN_REVIEW for the bounded fixes below. Independent
browser validation: PASS. Full audit closure remains PARTIAL for the explicitly
listed remaining limits. This report follows
the [measured audit](VETORA-UX-AUDIT-2026-11-04.md) and the user's instruction
«вноси изменения тогда». The target is `pethelp-product-uat-01`, Owner8158/API3368.
The older reconcile8081 implementation is not used.

## Implemented behavior

| Audit | Change |
|---|---|
| U01 | Category artwork uses each original PNG's alpha≥64 bounds to center and normalize the visible subject. Labels use a common alignment and height. Unavailable future categories are omitted from the public choice. |
| U02 | Shared Owner columns stack below1100px so a tablet service row has room for its name and price. Existing exact service/slot identities and authoritative refresh remain in place. |
| U03 | Connected clinics may reuse an existing permission-backed branch photo only when both normalized branch name and address match exactly. Directory photos remain unchanged; unmatched clinics retain an explicit illustration. |
| U04 | One search is inside the compact banner, with a short title, explanatory copy and the existing transparent animal artwork. Obsolete public/Owner hero masks are removed. At320px the headline spans the banner above the description/artwork row. |
| U05 | Cards distinguish «Запись через Vetora» and «Справочник», use consistent media/caption areas and describe the next action. Home previews omit repetitive comparison placeholders. |
| U06 | Search, card and filter actions have at least44px height. The mobile details disclosure also has a44px target. |
| U07 | Mobile checkout starts with a compact visit summary; address and additional conditions can be expanded. The footer explains incomplete fields/consents. Validation, consent capture and submission/idempotency behavior remain unchanged. |
| U08 | Empty availability offers another service and refresh, without a disabled continuation panel. |
| U09 | Search results expose «Сбросить поиск», clearing the query while retaining the chosen result category. |
| U10 | Desktop keeps the sidebar brand and uses a contextual header; tablet/mobile keep the header brand without a second visible logo. The user-restored sidebar/rail/mobile navigation remain. |
| U11 | Zero-pet selection shows its existing addition action without an impossible «Выберите питомца» footer. |
| U13 | Current shell rules live in one named stylesheet module; existing unrelated generated and legacy styling is retained. This is a bounded consolidation, not a full CSS rewrite. |

## Files

- `apps/owner-app/src/guest/category-artwork.ts`, `DiscoveryHome.tsx`,
  `DiscoveryHomeArtwork.tsx`, `HomeClinicCards.tsx`, `clinic-directory.ts`,
  `PublicSearchResults.tsx`, `GuestBookingScreen.tsx`.
- `apps/owner-app/src/ui/vetora-shell-css.ts`, `VetoraShell.tsx`,
  `OwnerLayout.tsx`, `OwnerArtwork.tsx`.
- `apps/owner-app/src/clinics/AvailabilityScreen.tsx`, `ClinicServiceScreen.tsx`,
  `apps/owner-app/src/pets/PetJourneyScreen.tsx`.
- Focused regression assertions in the adjacent availability, clinic-directory,
  search-results, guest-booking, pet-journey and OwnerArtwork test files.
- `dev/vetora-ux-fix/TASK.md`, this report and the current-state checkpoint.

Existing dirty changes outside this scope were preserved. No original image
bytes, dependencies, public API/schema, backend code or database data changed.

## Verification

- Owner TypeScript: PASS, exit0.
- ESLint for changed source/test files: PASS, exit0; final changed CSS/artwork
  sources and artwork regression checked again after the second repair.
- Initial affected checks:10 suites/57 tests PASS. These cover guest checkout,
  media matching, search/results, availability, clinic services, pet selection,
  public aggregator, foundation, Owner design and root layout.
- After the availability restoration repair:17 availability tests PASS. The
  additional regression restores the exact retained slot/version and refreshes
  it before handoff; stale/scope/species guards remain covered.
- OwnerArtwork:4 tests PASS, including verified branch-photo load failure and
  truthful illustration recovery. Across these focused runs,11 suites/62 distinct
  tests pass; previously passed unrelated suites were not rerun.
- Conflict-marker search in the affected Owner source areas: no matches.
- Focused `git diff --check`: PASS. Named untracked source/report files also pass
  whitespace, final-newline and conflict-marker checks.
- Browser at390/430/680/768/900/1024/1440/1920: alpha-bound category centers differ
  by at most0.003px, visible symbol size/labels align, hero has one search/no mask,
  sidebar is retained, main action targets meet44px, tablet service names are
  readable, search reset and empty-availability recovery work.
- The768px service label is now360×18px, previously76×90px. Category visible-size
  ratio is1.00025, with zero label-row spread.
- All8 source-branch photo cards decode at all8 widths; the synthetic card is
  explicitly an illustration. The first runner used obsolete card copy and read
  lazy images before decoding; its8 photo false negatives are superseded by
  `followup.json`, not counted as product failures or silently discarded.
- Controlled mobile checkout: first input moves from y637 to y460; expanded
  visit details, consents and scroll tail remain reachable. Only3 local bootstrap
  fixtures were fulfilled; no actual backend write or final submit was performed.
- Additional320px repair: zero headline/art intersections and outer overflow;
  390px geometry unchanged. Controlled Owner1440 transparent artwork has no masks.
- Controlled empty-pet views at390/1440: one «Добавить питомца» action, no
  impossible selection/footer action. Independent final verdict:200/200 main
  assertions PASS after the8 documented harness corrections, plus the focused
  narrow-banner, Owner-artwork and zero-pet follow-ups. No unresolved browser
  failures or page/console/request errors in the measured main run.

The runtime was restarted from the correct worktree with file watching enabled.
`http://localhost:8158` returns200. API3368 retains the existing isolated synthetic
dataset; no seeding, reset, OTP or real booking operation was performed.

## Reference and evidence

The supplied saved SberHealth HTML/CSS was rendered offline with JavaScript
disabled and external traffic blocked. Existing mobile pictures were separately
used as labelled local fallbacks for missing saved desktop sources. Its original
fonts were unavailable. This supports composition and responsive-pattern review,
not font/pixel parity or carousel behavior. No supplied Sber script, tracker,
image, logo, copy or stylesheet was imported into Vetora.

Patterns applied: one action within the banner, consistent card artwork slots,
clear section hierarchy, compact mobile content and explicit recovery actions.
Vetora branding, illustrations, clinic photographs and the restored sidebar are
retained.

Temporary reproducible evidence:

- Before: `/tmp/pethelp-full-ux-audit.M5ubj1`,
  `/tmp/vetora-ux-optical.ZtRrga/optical.json`.
- After: `/tmp/pethelp-ux-acceptance.8hjtrp`.
- Independent final receipt:
  [verdict.md](/tmp/pethelp-ux-acceptance.8hjtrp/verdict.md).
- Offline reference: `/tmp/sber-offline-reference.JwrIJa`.

Selected after screenshots:
[desktop home](/tmp/pethelp-ux-acceptance.8hjtrp/home-1440.png),
[mobile home](/tmp/pethelp-ux-acceptance.8hjtrp/repair2-home-390.png),
[320px home](/tmp/pethelp-ux-acceptance.8hjtrp/repair2-home-320.png),
[tablet service](/tmp/pethelp-ux-acceptance.8hjtrp/clinic-detail-768.png),
[mobile checkout](/tmp/pethelp-ux-acceptance.8hjtrp/controlled-checkout-top-390.png),
[checkout tail](/tmp/pethelp-ux-acceptance.8hjtrp/controlled-checkout-tail-390.png),
[all branch photos](/tmp/pethelp-ux-acceptance.8hjtrp/photo-truth-1440.png).

Root reviewed the desktop/mobile home, tablet service, empty availability,
mobile checkout top/tail,320px repair, controlled Owner home and zero-pet
screenshots. All four task stages pass their bounded acceptance criteria.

## Remaining limits

- Eight real reference branches have real sourced photos. The synthetic API
  clinic has no real branch photograph and intentionally keeps its illustration.
  General clinic-media authoring/read-model support is outside this UI patch.
- U12 remains open: large original navigation images and one directory photo
  have not been compressed or replaced with responsive derivatives.
- Clinic hours, ratings and operational readiness are not available in the
  current contracts; cards do not invent these comparison facts.
- Controlled checkout/account fixtures verify layout only. Real signed-in/native
  use, provider integration, human UAT and real booking acceptance are not claimed.
