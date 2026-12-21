# Acceptance closure results

**PARTIAL / BLOCKED**. Two cycles exhausted; no release claim.

| Execution | Result | Exit |
|---|---|---|
| Portal Node22 tsc --noEmit | PASS | 0 |
| git diff --check (tracked changes) | PASS | 0 |
| Cycle1 fresh-DB integration | Hung test barrier; terminated, no completed suite | 1 (harness exit after Jest SIGTERM) |
| Cycle2 fresh-DB integration | 8 PASS / 2 FAIL; lingering-handle warning | 1 |
| Chrome unmocked workflow | 6 steps PASS / 1 FAIL; 20 screens | 1 |
| Chrome isolated rendered UI-denial harness, final | 5 reported PASS / 5 FAIL; stale proof limited | 1 |
| SQL/direct HTTP post-restriction | 10 PASS | 0 |
| Actual Chrome zoom200% | FAIL before extension worker available | 1 |

Commands: Node22 `node dev/clinical-safety-01a-closure/run.mjs integration`; `cd apps/clinic-portal && tsc --noEmit`; Node22 `node dev/clinical-safety-01a-closure/{browser,ui-denial,post-restriction,zoom}.mjs`. Private fixture identity guarded before each mutation-capable harness. Initial UI malformed-mock attempt is retained and not additional coverage.

| Criterion | Verdict | Evidence / limit |
|---|---|---|
| SENSITIVE_UI_DENIAL_INVALIDATION | PARTIAL | Immediate cleanup implemented; outer refresh loses unsaved work, SAVE proof incomplete |
| SHARING_PROOF_FIXTURE | PASS | Legacy absent header omitted; real auth retained; coherence failure is separate |
| SHARING_LOCK_ORDER_VALIDATION | PARTIAL | Static root-before-share sound; revoke runtime assertion not reached |
| SHARING_LIST_REVOKE_INTEGRATION | FAIL | Missing empty body ->400 before SQL admission |
| INTEGRATION_HOOK_CLEANUP | PARTIAL | Final process exits1; lingering handles warned; first run required termination |
| RESTRICTED_RESULT_READ / WRITE | PASS | post-restriction10checks; GET/PATCH/publish/amend404 |
| OWNER_DIARY_BOTH_PROJECTIONS | PASS | Filtered API payload excludes affected IDs, retains unrelated |
| SHARING_RESULT_AMENDMENT_DENIAL | PASS | Active affected RESULT and independent AMENDMENT404; unrelated RESULT200 |
| LEGACY_RESTRICTED_READ | PARTIAL | Intended full test aborts before restriction on coherence invariant; previous evidence only |
| RESTRICT_VS_READ_RACE | PASS | Both actual SQL lock orders in completed cycle2 passing tests |
| RESTRICT_VS_PUBLISH_RACE | PASS | Both actual publish/restrict barrier orders pass cycle2 |
| CURRENT_AUTHORITY_REVOCATION / IDEMPOTENCY_REPLAY | PASS (focused integration) | Passing authority/competing-command tests; sharing replay family fails before assertion |
| TARGET_SYNTHETIC_FIXTURE | PASS | Assigned verified F/G; canonical target lifecycle; exact-source receptionist grants |
| BROWSER_OWNER_RESTRICTION | PARTIAL | Before publication visible and foreground availability banner; no reopen/affected-detail absence proof |
| BROWSER_VET_RESTRICTION | FAIL | Published target visible before; post-restriction expected heading timeout |
| BROWSER_CLINIC_INCIDENT | PASS (focused steps) | Scoped controls, report-only keeps read200, explicit restriction200 and neutral operational state |
| CLIENT_CACHE_REVALIDATION | PARTIAL | Owner foreground path exercised; other caches/reopen unverified |
| FOCUSED_ACCESSIBILITY | PARTIAL | 20screens390/768/1440/2048: Axe serious/critical0, overflow0; keyboard/focus incomplete; actual200% missing |
| FILE_OCR_LINEAGE | NOT_VERIFIED / PARTIAL | See explicit per-surface inventory; no invented lineage |
| INDEPENDENT_SECURITY_REVIEW | PARTIAL / CHANGES REQUIRED | One read-only review plus final-evidence addendum |

Controlled races use real PostgreSQL locks, observed pg_stat_activity and barrier release. Do not count sleeps/polling delay as race proof. Sharing list/revoke race fails and cannot establish final outcomes; direct share denial PASS does not repair this gap.

UI rendered checks actually demonstrate publish403, amend404, follow-up read404 and refresh403 neutral state with no textarea/SECRET/action buttons. Stale scenario reports PASS but does not await released late response/render. Save401/403/404, network and409 are failed harness cases, not safety PASS. No repeated-server-denial acceptance. Independent review additionally finds authorized unsaved draft/amendment loss on refresh/network.

Evidence: [integration](evidence/CLINICAL-SAFETY-01A-ACCEPTANCE-CLOSURE/integration-cycle2.log), [Chrome](evidence/CLINICAL-SAFETY-01A-ACCEPTANCE-CLOSURE/browser.json), [UI](evidence/CLINICAL-SAFETY-01A-ACCEPTANCE-CLOSURE/ui-denial.json), [SQL/API](evidence/CLINICAL-SAFETY-01A-ACCEPTANCE-CLOSURE/post-restriction.json), [zoom](evidence/CLINICAL-SAFETY-01A-ACCEPTANCE-CLOSURE/zoom.json), [coverage](evidence/CLINICAL-SAFETY-01A-ACCEPTANCE-CLOSURE/file-ocr-coverage.json), [review](evidence/CLINICAL-SAFETY-01A-ACCEPTANCE-CLOSURE/review.md).

Historical PASS reused: backend47, Owner14, guest16, prior migration/build checks. None rerun or added to current counts. No real clinical acceptance or production enablement inferred.
