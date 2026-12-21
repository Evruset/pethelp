# CLINICAL-UX-STATE-01 acceptance

**PASS — focused scope only**, 2026-10-22. Final32unique rendered cases; no failed or skipped cases. Independent read-only review PASS.

| Requirement | Cases | Final result |
|---|---:|---|
| U01 draft survives network refresh failure and retry |1|PASS|
| U02 amendment survives503 and foreground connection failure |1|PASS|
| U03 409 retains local/server context, blocks publication, explicitly reconciles version |1|PASS|
| U04 same-context refresh preserves dirty, updates clean, handles PUBLISHED including status-only transition |4|PASS|
| U05 SAVE401/403/404 clears without follow-up read |3|PASS|
| U06 PUBLISH401/403/404 clears original and confirmation |3|PASS|
| U07 AMEND401/403/404 clears original/amendment snapshots and local text |3|PASS|
| U08 follow-up read and context refresh401/403/404 clear state |6|PASS|
| U09 deferred successful read and SAVE released/awaited after denial cannot restore text |2|PASS|
| U10 patient/appointment/visit/session and prior SAVE/PUBLISH/attestation response isolation |6|PASS|
| U11 denial latch keeps actions inaccessible after focus/online/re-render |1|PASS|
| U12 unsaved network-failed SAVE never shows Saved |1|PASS|

All exit criteria PASS: AUTHORIZED_UNSAVED_DRAFT_PRESERVED; AUTHORIZED_UNSAVED_AMENDMENT_PRESERVED; NETWORK_FAILURE_RECOVERY; VERSION_CONFLICT_RECOVERY; SAME_CONTEXT_REFRESH; DENIAL_401_403_404_CLEANUP; STALE_RESPONSE_FENCE; PATIENT_CONTEXT_ISOLATION; RENDERED_TEST_AUTHENTICITY; FOCUSED_TESTS; CLINIC_TYPECHECK; INDEPENDENT_REVIEW.

## Reproduction and exits

From `apps/clinic-portal`, Node22.22.2 on PATH:

```
node_modules/.bin/playwright test -c playwright.clinical-state.config.ts
npm run typecheck
```

From repository root:

```
git diff --check
```

| Check | Final result | Exit |
|---|---|---:|
| Affected component suite + focused UI-denial harness |32PASS,28.0s (16editor +16denial) |0|
| Clinic Portal TypeScript |PASS|0|
| git diff --check |PASS|0|
| Independent review |PASS, no blocking findings |not a process|

No webServer/build/backend/Owner/full-suite command. Existing previews are unnecessary to reproduce. The previous Docker-backed ui-denial harness was not run; the new deterministic rendered harness replaces it for this narrow task and does not overwrite it.

## Historical execution within this stage

Initial mistyped output paths: shell file creation errors, Playwright “No tests found”, exit1. Initial actual suite:10PASS17FAIL, exit1, missing native crypto in insecure test origin prevented attestation. Initial typecheck exit0. Repair1:30PASS exit0; typecheck exit0. Repair2/final:32PASS exit0; typecheck exit0. No test assertion was weakened to obtain green. No prior32/30/10 counts are summed into current coverage. Successful checks were rerun after relevant changes only.

Historical backend47PASS/Owner14PASS/Guest16PASS/migrationPASS remain historical; none executed or counted anew.

## Evidence

- [Final tests](evidence/CLINICAL-UX-STATE-01/tests-final.log)
- [Final typecheck](evidence/CLINICAL-UX-STATE-01/typecheck-final.log)
- [Independent review](evidence/CLINICAL-UX-STATE-01/review.md)
- [Initial failing tests](evidence/CLINICAL-UX-STATE-01/tests-initial.log)
- [Repair1 tests](evidence/CLINICAL-UX-STATE-01/tests-repair1.log)

No whole01A/release claim. Full containment acceptance remains PARTIAL under its historical report. D04_2_CLINICAL_APPROVAL=PENDING; PRIVACY_LEGAL_APPROVAL=PENDING; G01=BLOCKED_EXTERNAL_AUTHORITY; REAL_MEDICAL_DATA=NOT_AUTHORIZED; PRODUCTION_RELEASE=NOT_AUTHORIZED.
