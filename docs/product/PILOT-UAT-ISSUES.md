# Pilot UAT issue register

2026-10-20 · Human UAT **PENDING**. Machine observations and policy/external gates are distinct. No whole-Pilot READY verdict.

| ID | Severity / kind | Finding / evidence | Current disposition | Owner / decision needed |
|---|---|---|---|---|
| UX03-01 | P1 defect | Unsaved/conflicted editor could publish older saved clinical text | FIXED: dirty guard on button and command, saved readback required; positive/negative regressions pass | Machine reviewer PASS; human clinician usability still pending |
| UX03-02 | P1 operational defect | Initial schedule from-now SSR selection could omit past slots of selected day | FIXED: initial full clinic-day read; actual past booked slot verified across device timezone | Human calendar workflow validation pending |
| UX03-03 | P1 product decision | Current backend permits completion without an explicit before/after-visit-time policy; future completion decision remains unresolved | OPEN. Rehearsal waited past actual slot end; no new temporal rule or activation | PO/clinical decision: allowed completion timing, exceptions, authority/audit expectations |
| UX03-04 | P1 Pilot operating contract | Clinical workspace is exact branch-role scoped; personal doctor assignment is absent | OPEN. No fictional assignment, no broadened permissions | PO/clinic decide whether branch-shared workflow is acceptable for first Pilot; assignment requires separate approved contract |
| UX03-05 | P1 external gate | Human Owner/reception/vet UAT, PO visual/clinical acceptance, real clinic/provider/native/production verification absent | PENDING; never inferred from automated tests | Assign actual participants/moderator/clinical reviewer and named acceptance revisions |
| UX03-06 | P2 capability boundary | Legacy file list/upload/download disabled in Pilot; patients registry UI feature disabled in this runtime | EXPLICIT LIMIT. Published textual clinical results supported; no invented files or flags enabled | Separate PO decision if either capability is required for Pilot; preserve scope freeze |
| UX03-07 | P2 measurement / environment | Initial cold Next dev navigation exceeded harness30s; production timing baseline absent | Retained diagnostic; resumed exact read phase, no command replay. Warm local single samples only | Production/native measurement after authorized environment exists |
| UX03-08 | P2 technical debt | Generated Next route type files can be incomplete during concurrent local dev compilation | RESOLVED in final local generation: standard Portal TypeScript PASS; supplementary source project also PASS | Serialize production build in isolated output/config; do not delete retained artifacts |
| UX03-09 | P2 UX/product gap | Guest cross-device recovery/claim and proxy client-IP policy remain02C limits | OPEN; guest never silently becomes owned clinical data | Explicit claim/proxy/provider contracts before broader public rollout |

No other verified openP0 within executed bounds. This does not certify absence of untested defects. Existing02C receipt-effect lint debt remains unchanged and is not relabelled a03regression.

## Blank human defect form

Issue ID___; participant pseudonym/role___; scenario/revision___; environment/viewport/zoom___; severity P0/P1/P2___; expected supported contract___; observed behavior___; minimal reproducible steps___; safe evidence reference___; patient/privacy hazard___; state/command outcome known/unknown___; owner___; workaround___; proposed decision___; retest result/date___; human acceptance___ . Never paste phone/name/medical content, tokens or receipt secrets into the issue body.

Severity: P0 wrong-patient/unauthorized exposure/data-integrity hazard; P1 task failure/false success/consequential ambiguity; P2 recoverable clarity/density/non-blocking measurement gap. Clinical safety reviewer may elevate; moderator cannot approve a new policy or close an external gate.


## 01A containment checkpoint — 2026-10-21

BLOCKING: sharing root/share lock-order inversion; restriction-filter-before-LIMIT catalog preservation; Owner native foreground listener regression and parser expectations; backend document-safety mock regression. Two repair cycles consumed. Full concurrency/sharing/legacy/guest/cache/browser matrix not executed. [01A acceptance](CLINICAL-SAFETY-IMPLEMENTATION-01A-ACCEPTANCE.md). Pilot/release remain blocked; this is isolated synthetic work only.


### 01A separate repair stage — 2026-10-21

Previous sharing HIGH lock inversion and MEDIUM LIMIT starvation resolved in code/review. Owner foreground crash fixed. Still BLOCKING: known-denial mutation UI content retention; 2 integration harness failures + teardown timeout; Chrome fixture/navigation/response-wait failure. No screenshots, actual UAT or full acceptance. Two additional cycles exhausted; [repair-stage evidence](CLINICAL-SAFETY-01A-REPAIR-AND-VERIFY.md).
