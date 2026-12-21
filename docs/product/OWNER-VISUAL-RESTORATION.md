# Owner Visual Restoration — V50 / Atlas

Status: **PARTIAL — all three screen groups implemented; visual acceptance incomplete**. Product Owner rejected the running Owner UI after a66-second recording on2026-10-15. Previous functional/build/overflow/token evidence is not visual acceptance. Prior Owner visual claims are INVALIDATED_BY_PRODUCT_OWNER_REJECTION; unaffected backend/booking functional checks remain sticky.

Worktree `pethelp-product-uat-01`, branch `agent/product-uat-01`, HEAD8dc349810480d253b363a262377494caecaba3a0. [Baseline and protected34 dirty Owner files](evidence/OWNER-VISUAL-RESTORATION/baseline.json); backups external under `/tmp/owner-visual-restoration-before`. No reset/reseed/repeated booking command/Clinic-Vet redesign/backend changes/commit/push/deployment.

## Source decision

Verified Atlas SHA256 `174bbf020000475775d396fd1e6946dc4365711d2bddf928647733129bdfbffb`. Final definitions at312–361 override initial Owner functions/nav. Final mobile source: quiet white surfaces, blue2467E8, compact petcontext/priority booking/personal booking action/health rows; four destinations Home/Book/Bookings/Health, profile in header. Hardware bezel/status/notch are presentation chrome, not app content.

`prototype-v50/index.html` is cross-checked and hashed in baseline. It has older glass/search-led desktop Home, floating dock, insurance/telemedicine/richer clinical placeholders; no corresponding auth screen. Those conflict with final Atlas mobile hierarchy and MVP data contracts. Decision: final Atlas atoms/hierarchy/navigation are primary; V50 informs substantive adaptive desktop placement. Existing RN UI is rejected and never the target. Atlas contains fixed mobile Owner previews, not authored tablet/desktop Owner layouts: wide-screen layout is an explicit adaptive interpretation, with source-bound comparisons and V50 cross-check, never a fabricated source screenshot.

Assets manifest was read: it contained only a placeholder. Atlas has six embedded WebP demo images and inline SVG icons; no raster licensing attribution was found in inspected sources. Existing supplied images are preserved; demo clinics/doctors/pets are not presented as actual API photographs. New native-compatible icon rasters come from the exact verified Atlas SVG vectors, with [provenance](evidence/OWNER-VISUAL-RESTORATION/icon-provenance.json). Photo fields absent from real DTOs remain an explicit imagery difference. No fabricated ratings, medical facts, contacts or business statuses.

## Implemented composition

All three groups A/B/C are implemented, not only the navigation shell. Native React Native components now use source-derived icons and quiet rows, pet identity, real booking priority, separate discovery sections, clinic context, date/time choices, review facts and clinical timeline. Mobile has four bottom destinations and fixed actions; tablet has an88px navigation rail; desktop has a224px sidebar, constrained workspace and substantive columns. Both service-first and clinic-first journeys remain available and reach review without submitting a booking during validation.

Removed: generic single-column screen shell; repeated explanatory catalog paragraphs; oversized catalog icon/action treatment; repeated mobile availability summary; duplicate profile heading; large diary content previews. Retained: actual pet selection/add, phone/OTP/retry, discovery/search, fresh service/availability checks, price conditions, review/uncertain-state guards, booking readback/cancel, published clinical results/amendments and sharing permissions. Added: adaptive page compositions, clear real clinic identity/address before mobile services, compact timeline rows, explicit empty/error/loading surfaces, heading focus and a keyboard-focusable scroll region. No backend capability or business rule added.

Atlas spacing/typography is not claimed pixel-identical. Actual buttons remain48px and bottom navigation75px for usable targets, compared with approximately45px/61px in final Atlas. Secondary text is darkened from#66758b to#596980 after a real contrast failure on pale surfaces. Longer retained fixture names/addresses wrap. Wide layouts interpret mobile Atlas hierarchy and cross-check V50; no authored wide Atlas Owner baseline exists.

## Source-bound visual matrix

[Browsable Atlas / Actual gallery](evidence/OWNER-VISUAL-RESTORATION/index.html). Each supported row has actual390/430/768/1024/1440 screenshots and genuine browser zoom200%, source screenshot hashes, actual hashes, timestamp, state and measured geometry. There are80 reference frames (16screens×5widths),132 indexed actual frames (22states×6, including6 explicitly marked historical pending replay frames) and a separate keyboard/scroll frame. These counts are not visual acceptance scores.

`REVIEWED_WITH_DEVIATIONS` below means source-bound composition inspected, not Product Owner approval or blanket VISUAL_PASS. Alternative has a reference-only row; pending now has an explicitly marked historical replay comparison. Documents is deliberately marked a capability/composition difference rather than a false equivalent.

| Screen | Atlas ID | Fresh actual interaction/state evidence | Visual verdict / explicit remaining differences |
|---|---|---|---|
| Authentication | owner-auth | Welcome, phone, OTP, invalid OTP; real local stub challenge and401; five widths+zoom for each | REVIEWED_WITH_DEVIATIONS. Phone hero/form/fixed action recognizable; OTP/welcome extend single reference. Wide brand/form adaptation; no external-provider evidence. |
| Home | owner-home final | Real no-selected-pet/no-booking context and actual confirmed next visit; pet switch, both booking entries, health | REVIEWED_WITH_DEVIATIONS. Source priority/action/health order restored. Real confirmed/empty replaces demo pending. No demo animal/doctor photo or invented health facts. |
| Pets | owner-pets final | Actual selected collection; Continue; responsive columns | REVIEWED_WITH_DEVIATIONS. Compact mobile rows restored; production selection/Continue differs from prototype immediate-open list. Add/empty/error unit-covered; no pet created for screenshots. |
| Pet profile | owner-pet final | Real species/created date; switch/history/bookings/book actions | REVIEWED_WITH_DEVIATIONS. Identity→sections→facts restored. No unverified allergy/weight/breed/image. Wide real booking summary is an adaptation. |
| Pet Diary / health history | owner-diary | Empty diary and actual published entry; detail navigation; retained appointment status | REVIEWED_WITH_DEVIATIONS. Compact timeline, real publication/date and appointment history. No fictitious next treatment plan/PDFs. |
| Published result | owner-documents / diary | Real retained published synthetic result, clinic/service/location, read-only detail | COMPOSITION_DIFFERENCE. Atlas documents landing/upload/filter is not equivalent to the implemented clinical-result detail. No fabricated documents/downloads. |
| Service discovery | owner-service | Real search/service rows; clinic-first alternative above mobile rows | REVIEWED_WITH_DEVIATIONS. Removed repeated row descriptions; real service inventory replaces prototype categories/popularity. |
| Clinic discovery | owner-catalog | Both clinic-first and service-first catalog, actual search, price/nearest-slot reads | REVIEWED_WITH_DEVIATIONS. Density veto fixed; compact cards. Actual addresses wrap, no unverified photos/ratings/doctors. |
| Clinic / service selection | owner-clinic | Actual identity/address/phone before mobile service choices; selection/search | REVIEWED_WITH_DEVIATIONS. Missing-context veto fixed. No fabricated clinic photograph/reviews; wide identity aside is interpreted. |
| Availability | owner-availability | Actual dates/time choices; costs/conditions and fixed Continue | REVIEWED_WITH_DEVIATIONS. Mobile duplicate blue summary removed. Server-derived slots/timezone; no prototype clinician facts. Zoom may require scroll before choices. |
| Booking review | owner-review | Actual pet/clinic/service/slot, price conditions; no submission | REVIEWED_WITH_DEVIATIONS. Source facts/cost/status explanation/fixed action. Navigation hidden to preserve send/uncertain locks. |
| Pending | owner-pending | Historical real API response replay; five widths+genuine zoom200%; existing browser auth reused; zero forwarded mutations | REPLAY_REVIEWED_WITH_DEVIATIONS. Visible historical marker on every frame; backend remained RELEASED. Taller mobile outcome/facts spacing, blue rather than Atlas amber pending notice, different detail/footer label; wide columns interpreted. Not current-state or live booking PASS. |
| My Bookings | owner-bookings | Actual active and history lists, detail navigation | REVIEWED_WITH_DEVIATIONS. Server status grouping; CONFIRMED only in confirmed group. List projection has no service name, so it is not invented. |
| Booking detail | owner-booking | Actual confirmed detail, context and timeline | REVIEWED_WITH_DEVIATIONS. Actual status differs from demo pending reference; existing actions/guards retained. |
| Confirmed | owner-confirmed | Existing active confirmed appointment | REVIEWED_WITH_DEVIATIONS. Supported production detail is different from Atlas immediate confirmation outcome; no booking replay to imitate outcome. |
| Alternative decision | owner-alternative | No retained active proposal | UNVERIFIED. Existing guarded alternative flow retained; no proposal invented/created. |

## Executed verification

- Affected component/navigation tests:13 suites,93 unique tests PASS on the final implementation. Includes session/route isolation, auth restart and both discovery paths; the final run avoids counting repeated targeted tests twice and exits0. A real QueryClient singleton in root-layout test retained disabled-query GC timers; explicit test teardown now clears it. Production cache behavior is unchanged.
- Owner TypeScript: PASS. Expo production web export: PASS, output `/tmp/owner-visual-restoration-web`. [Check evidence](evidence/OWNER-VISUAL-RESTORATION/checks/).
- Integrated actual-browser journeys: service-first and clinic-first to review PASS read-only; booking/pet/consent writes blocked. Real Owner/API GETs used; no booking submission, cancellation, completion, reset or reseed.
- Main102 frames, auth24 frames and historical replay6 frames: no external page overflow and zero serious/critical Axe findings. Normal widths390/430/768/1024/1440; zoom has `chrome.tabs.getZoom()==2`, physical1440×900, layout720×450, DPR2, visualViewport.scale1. This proves genuine browser zoom/reflow; it does not replace composition review.
- Keyboard at real zoom200%: route heading receives focus; Tab reaches scroll region; PageDown scrolls; Tab reaches submit; fixed action stays within450CSS-px viewport. No Enter/submission. [Actual keyboard result](evidence/OWNER-VISUAL-RESTORATION/keyboard-results.json).
- Independent source review: PASS/NO VETO for preserved booking command/idempotency/readback, authority scoping and navigation locks. Root verified `Screen` is a direct `OwnerScaffold` re-export. Independent visual review found catalog density and mobile clinic-context vetoes; both were fixed and re-reviewed on15 fresh390/1440/zoom frames: PASS_WITH_DEVIATIONS for repaired surfaces. Review/bookings/detail bounded review also found no overlap, with documented differences. No human acceptance inferred.
- OTP invalid-code evidence uses existing development DeterministicOtpDeliveryStub and the Atlas example input when retained Owner has no phone identity; no external contact/provider or successful login claimed. Expo development-only401 toast was dismissed through its button before app error-state captures; app alert remains visible.
- Unaffected backend/Core/25synthetic/Clinic gates kept sticky. All11 protected Clinic source hashes match prior journal verification; all34 baseline dirty Owner files preserved. No API contract or future-visit completion policy changed. Final `git diff --check`: PASS.

## Real API / data truth

Existing `/v1/owner/pets`, `/v1/owner/pets/:petId/diary`, `/v1/owner/appointments` and detail, public clinic/service inventory and existing availability reads supply the UI. Existing `/v1/auth/otp/request` and `/v1/auth/otp/verify` were exercised only against the local deterministic development stub. API adapters, command bodies, server-time and idempotency/state rules are unchanged from the retained continuation baseline. Missing photos, clinician details, ratings and clinical facts are omitted. Synthetic names/addresses remain visibly marked demo; raw fixture suffixes are transformed only through existing human-readable display mappings.

## Open acceptance limits / continuation

Whole restoration remains **PARTIAL**. No known unresolved functional P0/P1 was found by this bounded change verification; absence of every possible P0/P1 is not asserted. Open visual acceptance blockers are: pending has source-bound historical replay coverage but no current/live fixture; alternative has no active proposal; documents reference is a different capability; full per-screen loading/error/uncertain/selected/focus matrix has not been freshly captured in the browser; native iOS/Android execution and new Product Owner visual acceptance are absent. Tablet/desktop adaptation, larger type/targets and missing licensed/data-bound photos remain explicit source differences. No blanket VISUAL_PASS or COMPLETE.

### Approved pending replay follow-up

Product Owner explicitly selected “Replay реального ответа; без backend-записи”. [Replay provenance/readback](evidence/OWNER-VISUAL-RESTORATION/pending-replay.json), [reproducible harness](../../dev/owner-visual-restoration/pending-replay.mjs). Saved response from2026-10-14T20:50:28.416Z is copied without changing status/IDs/timestamps; only fixture annotations startsAt/day are excluded to satisfy the strict response DTO. The exact original pet/service/slot was selected from real current inventory, and the existing review fresh-read guards ran. One browser-local POST attempt was fulfilled from the saved response; no mutating request reached backend and no new auth session was created. Readback compared holdId/state before and after: RELEASED unchanged. Historical aggregateVersion1 belongs to the saved response, not a current-state assertion. No follow-up action/cancellation was clicked. The harness safely refuses future reruns after the exact original slot expires/disappears; it never substitutes another slot or overrides server time.

Each screenshot carries a visible replay annotation injected by the evidence harness, not application source. This is a real rendering of the application pending component, not an invented screenshot or current booking fact. Composition was inspected against owner-pending: longer real facts/taller spacing, blue versus amber pending notice and different detail/footer labels remain differences. No new UI production change or broad retest was needed;93tests/type/export remain sticky.

Next continuation starts from this implementation/gallery, not from a new shell redesign: inspect remaining state gaps, use retained real states when available, and resolve the documents/source scope and imagery/data constraints without inventing backend functions or facts. Do not rerun unaffected green Core/Clinic gates or repeat booking commands.

## Run the updated UI

Owner is already running at `http://localhost:8090`; retained backend3310/Clinic3320 are unchanged. Do not start a second process on occupied8090. With the retained backend already running, exact Owner command:

```sh
cd /Users/evrusetskiy/work/pethelp-product-uat-01/apps/owner-app
env -u CI PATH=/Users/evrusetskiy/.nvm/versions/node/v22.22.2/bin:$PATH EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:3310 EXPO_PUBLIC_PRODUCT_DEMO=true EXPO_NO_TELEMETRY=1 npm run web -- --port 8090 --host localhost
```

[Final verification, source hashes and git summary](evidence/OWNER-VISUAL-RESTORATION/verification.json). Git includes earlier dirty work; no commit/push/merge/deploy/reset/clean performed.

## OWNER-VISUAL-POLISH-01 continuation —2026-10-18

The new explicit PO decision supersedes the mandatory authentication/normal-pet prerequisite for public browse and guest booking only. The earlier132actual/80reference and their acceptance limits remain historical baseline. See [current report/exit matrix](OWNER-VISUAL-POLISH-01.md), [guest contract and authority reconciliation](GUEST-BOOKING-CONTRACT.md), and [fresh Atlas/Actual gallery](evidence/OWNER-VISUAL-POLISH-01/index.html). No whole-goal visual PASS or PO acceptance is retroactively added to this report.

Public Home, both anonymous discovery paths, minimal guest form, canonical guest hold/secure status, optional registration, scoped unverified clinic contact and protected Owner mode are now implemented. Backend migrations/API changes are narrowly authorized by the new decision; earlier statement “no backend changes” describes the earlier restoration scope only. New commands/tests use new disposable PG55518, never the retained55484QA database. The latter supplied only PostgreSQL-enforced read-only genuine published diary/result/history projections for explicitly labelled HISTORICAL_REPLAY frames. Fresh isolated guest pending/confirm/reject/cancel and Owner pending do not reuse old booking commands. Alternative remains UNVERIFIED; Documents remains published-result detail, not an invented document-management capability. Atlas-authored mobile vs adaptive wide interpretation, missing real photo/doctor/rating facts, native-device execution and human acceptance remain explicit limits.
