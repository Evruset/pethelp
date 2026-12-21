# CLINICAL-SAFETY-01A-BROWSER-REMAINDER — PARTIAL

2026-10-25. Bounded synthetic browser containment continuation, maximum2 repair cycles, both used. Final genuine browser journey **6 PASS / 1 FAIL, natural exit1**. R06 late-response completion remains unverified. No third repair or automatic01B. Full01A acceptance remains PARTIAL; no release authorization.

## Original three failures

[Exact diagnostic table](evidence/CLINICAL-SAFETY-01A-BROWSER-REMAINDER/diagnostics.md) reconciles actual predecessor JSON/log/source, rather than inferring from its summary.

| Predecessor failure | Actual cause | Closure |
|---|---|---|
| step1 warm Vet | Positive target locator matched consultation and owner-shared projection; genuine result200 preceded strict-selector failure | Accessible consultation scope with exact count1; both real projections warmed in final run |
| step4 B05/C05/C06 | Same ambiguous positive locator stopped before actual denial/held-response setup | Denial now exercised; R05 PASS, R06 FAIL on a distinct completion lifecycle issue |
| step5 B04/B07 Owner | Health was selected while unrelated result detail remained mounted; expected banner timed out, no actual away/back | Real Главная→Здоровье→История здоровья and exact scheduled-minute appointment reopen; R01/R02/R03 PASS |

All three original failures are HARNESS_SELECTOR_ERROR, including the navigation assumption. They did not justify production changes. No backend contract defect or assignment fixture defect was established by those failures.

## Changes justified by actual retest

Repair1 corrected harness denial lifecycle handling: real404 plus neutral rendered context, rather than an unbounded Response.finished wait while another response was held. On a new database this demonstrated a separate **CACHE_INVALIDATION_DEFECT**: clinical editor removed, but sibling SharedMedicalSection retained target and amendment (global body target1/amendment1/textareas0). Actual browser evidence is [browser-repair1.json](evidence/CLINICAL-SAFETY-01A-BROWSER-REMAINDER/browser-repair1.json), R05.

Repair2 changes exactly two production modules:

- `apps/clinic-portal/components/clinical/ClinicalWorkflowPanel.tsx`: optional stable parent notification on authoritative denial or first verified safetyRestricted transition. Recoverable network/503/409 paths do not notify.
- `apps/clinic-portal/components/veterinarian/VeterinarianVisitWorkspace.tsx`: parent increments a generation key for **SharedMedicalSection only**. Existing unmount cleanup marks old consumers inactive and aborts pending reads; a fresh real server listing retains unrelated resources. ClinicalDraft and the clinical workspace do not receive that key. Identity/proof/dirty-text architecture is preserved.

Focused harness in `dev/clinical-safety-01a-browser-remainder/` reuses predecessor fixture construction, with independent runtime/ports/guards. It uses named accessible scopes/count1, actual home navigation, actual target appointment metadata, and genuine held responses. Repair2 also attempted to resolve held-response completion by fulfilling captured real bytes with origin status/content-type and transport framing headers removed. **That attempt did not resolve the timeout.** No fabricated clinical/auth/incident/Owner payloads.

## Actual API, SQL and browser sequence

Final child DB `clinical_workflow_01_e4b599538b634f3a969927f2728ea34c`, loopback61504/internal5432, owner clinical_synthetic, stage Compose project `clinical_workflow_01_857d8ec24cc446ca93aa7910fcd71948`, test/PILOT_V1, exact synthetic marker. Host/port/database/owner/project/environment guards precede writes. Source API3357, Clinic8367, Owner8137. Prior databases, previews and evidence retained.

[Final fixture provenance](evidence/CLINICAL-SAFETY-01A-BROWSER-REMAINDER/fixture-clinical_workflow_01_e4b599538b634f3a969927f2728ea34c.json): bootstrap synthetic verified identity links, shift, Owner/pet and scoped responder;25 genuine HTTP canonical commands include booking/confirm/assign/attest/start/draft/save/complete/publish/amend and explicit selected sharing. Target and unrelated encounter assigned to different verified doctors. Real clock awaited before start; no historical timestamp rewriting. Fresh empty child database for each mutating diagnostic/repair journey, no retained fixture reuse.

[Final browser JSON](evidence/CLINICAL-SAFETY-01A-BROWSER-REMAINDER/browser-final.json) contains actual URLs, HTTP events, SQL before/after and rendered assertions for every case. Owner initially sees target plus amendment. Clinic report-only returns200/REPORT_RECORDED and target remains readable200. Restriction UI command returns200/RESTRICTION_APPLIED. SQL: safety_restricted=true, generation1, restriction1, audit1, outbox1; report and restriction incidents OPEN. Source and amendment row hashes unchanged; unrelated restriction generation0.

| Case | Final result | Evidence |
|---|---|---|
| R01 Owner new admission | PASS | Genuine diary200 filtered text/result/amendment/incident IDs; unrelated card and detail visible |
| R02 Owner reopen | PASS | Same session actual away/back, exact hold/detail200 then diary200; no affected text |
| R03 foreground/reconnect | PASS within supported event scope | Window focus/offline/online events plus browser network interruption; actual post-reconnect diary200 filtered/banner. OS tab switching not verified |
| R04 fresh assigned Vet | PASS | Exact assigned visit reload, neutral/restricted heading, no target/amendment/textareas/publish; direct current read404 |
| R05 denial/cache cleanup | PASS | Both warmed Vet contexts receive actual404, own editor removed; whole-body target/amendment absent, no draft/publish controls |
| R06 late response | **FAIL / UNVERIFIED** | `WAIT_TIMEOUT earlier real clinical result body finished`; see boundary below |
| R07 roles/unrelated | PASS | Admin medical/metadata/restriction403, responder medical403; report-only distinct; unrelated assigned editor available; Owner filtered response has no incident IDs |

## Late-response boundary and terminal outcomes

Harness captured two actual pre-restriction authorized200 bodies: clinical result and independent selected-share RESULT. No new post-restriction backend admission is implied. Clinical route gate is explicitly released after both contexts learn404; route fulfillment and browser response acquisition return, but bounded `Response.finished()` times out. The sequential R06 path never reaches shared-response release/await or final DOM assertions after both completions. Global finally releases both gates and awaits route-handler completion; cleanup **does not prove** R06. At timeout global DOM snapshot target0/amendment0/textareas0. No observed restoration, and no successful late-response completion acceptance.

Exact underlying browser/transport lifecycle cause is UNVERIFIED; this is an unresolved harness completion failure, not evidence of backend disclosure or proof of race safety. Do not weaken the awaited-response requirement or call route-handler completion equivalent to browser body consumption.

| Attempt/check | Terminal outcome |
|---|---|
| Premature startup before first fixture | ENOENT, no journey/mutation; retained diagnostic log, not coverage |
| Initial diagnostic | R01–R03 PASS then unbounded denial lifecycle hang; owned browser/API stopped, exit1; raw RUNNING JSON plus explicit terminal supplement |
| Repair1 |5PASS/2FAIL, natural exit1 (R05 cached projection, R06 bounded completion timeout) |
| Repair2 final |6PASS/1FAIL, natural exit1 (R06) |
| Changed Clinic UI typecheck | exit0 |
| Final git diff --check | exit0 |

Raw outcomes and terminal supplements are in [evidence](evidence/CLINICAL-SAFETY-01A-BROWSER-REMAINDER/). Focused final screenshots: owner-before, owner-after-diary, failed-R06 and clinic-after; earlier failed-attempt frames retained, no large new viewport gallery.

## Remaining boundaries and gates

No push/polling SLA: client removal follows supported fresh admission, foreground/reconnect/reopen or known authority denial. Already delivered external copies and offline screens before any new authority signal cannot be recalled. R03 proves dispatched browser application lifecycle events/network disconnect, not native OS foreground. R07 proves unrelated editor availability, not a new unrelated publication command.

Historical32 rendered editor tests and9 sharing integration tests/10 controlled PostgreSQL interleavings reused; no backend unit/Owner/guest/migration compatibility rerun. New-child migration initializes the fixture only. Prior12viewport checks are prior evidence, not repeated current visual acceptance. Native Chrome200% **NOT_VERIFIED**, no custom zoom infrastructure attempted. FILE_OCR_LINEAGE **NOT_VERIFIED**: prior narrower inventory remains—Owner legacy document/care-summary routes profile-disabled, OCR/review and Clinic shared DOCUMENT active and outside this verification. Do not infer all document paths disabled.

G01 BLOCKED_EXTERNAL_AUTHORITY; clinical and privacy/legal approvals PENDING; D04.2 correction and restriction release NOT_IMPLEMENTED; real medical data NOT_AUTHORIZED; REAL_PILOT BLOCKED; RELEASE NOT_AUTHORIZED; FULL_01A_ACCEPTANCE PARTIAL pending separate consolidated gate review.

## Independent review and repository discipline

One targeted read-only reviewer `/root/remainder_review`, same-model inherited context, root sole writer. [Final conclusion](evidence/CLINICAL-SAFETY-01A-BROWSER-REMAINDER/independent-review.md): PARTIAL, acceptance blocked by R06, no additional production/report veto; scope includes provenance, genuine held responses, actual failures and truthful PARTIAL reporting. No independent rerun claim.

Branch `agent/product-uat-01`, HEAD `8dc349810480d253b363a262377494caecaba3a0`, index empty. No staging/commit/push/merge/rebase/deploy/Jira/Confluence/notification/release operations. Preexisting dirty source preserved; stage-generated Next tsconfig includes removed without removing old includes. Only owned stage diagnostic browser/API stopped; other previews untouched.

Changed areas: two production components; new focused dev runtime/fixture/browser files; these two reports; evidence directory; one current-state checkpoint. Credentials/manifests remain ignored/private. Adaptive-orchestrator C3/R3 applied with exact-file continuation searches, no repository-wide indexing or general-purpose fixture framework. Tool budget/count exact cumulative values unavailable after context compaction; no invented token counts. **Efficiency INEFFICIENT:** avoidable initial launch ordering and repeated response-completion harness failures consumed both repair cycles, leaving R06 unresolved. Stop at bounded PARTIAL; no automatic follow-up implementation.
