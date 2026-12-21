# INTEGRATION-01 acceptance

**PASS — focused integration only**,2026-10-23.9unique Jest cases PASS,8unchanged historical cases excluded, no failure/timeout/open-handle warning. Ten controlled race interleavings are subscenarios, not extra Jest passes. I12 is hook/terminal evidence, not an additional test count.

| Criterion | Result | Executed proof |
|---|---|---|
| I01 Coherent amendment fixture |PASS|203canonical HTTP amendments/203matching diary rows; immutable hashes|
| I02 Filter before LIMIT |PASS|206resources before; unfiltered LIMIT201 starves unrelated RESULT; filtered API200/truncated then2/not truncated repeatedly|
| I03 Canonical revoke |PASS|Body{}, root lock before share lock, REVOKED/version2, SQL/event/readback|
| I04 Restrict versus share read |PASS|RESULT both controlled orders; later404/unrelated200|
| I05 Restrict versus revoke |PASS|List/restrict/revoke plus revoke-first competing flow finish, no deadlock|
| I06 Restrict versus listing |PASS|Clinic LIST and Owner CATALOG both orders; correct affected filtering/unrelated presence|
| I07 Independent amendment |PASS|Separate amendment-only grant cannot bypass source restriction; both race orders|
| I08 Legacy workflow-off |PASS|Legitimate unrestricted200, restricted RESULT/AMENDMENT404, started_at remains null|
| I09 Current authority/consent |PASS|Inactive+revoked membership, downgraded role, inactive incident grant, revoked share, unrelated consent survives|
| I10 Restricted replay |PASS|Amendment replay404; share replay201 with empty current references; new restricted grant404|
| I11 Exactly-once/idempotency |PASS|Winning revoke200/stale409, correct replay/wrong version409; one grant/revoke/restriction audit/outbox effect|
| I12 Cleanup |PASS|Natural exit0, pending requests/tasks/transactions0, HTTP stopped,pool ended,remaining DB sessions0|

All stage exit flags PASS: PAGINATION_FIXTURE_COHERENCE; RESTRICTED_REFERENCES_BEFORE_LIMIT; REVOKE_REQUEST_CONTRACT; SHARING_REVOKE_INTEGRATION; SHARING_ROOT_LOCK_ORDER; RESTRICT_VS_SHARE_READ; RESTRICT_VS_SHARE_REVOKE; RESTRICT_VS_SHARE_LIST; INDEPENDENT_AMENDMENT_RESTRICTION; LEGACY_RESTRICTION_FEATURE_OFF; CURRENT_AUTHORITY_AND_CONSENT; RESTRICTED_REPLAY; AUDIT_OUTBOX_IDEMPOTENCY; HARNESS_LIFECYCLE; FOCUSED_INTEGRATION_SUITE; INDEPENDENT_REVIEW.

## Commands/exits

Node22.22.2 on PATH, from repo root:

```
node dev/clinical-safety-01a-integration-01/prepare.mjs
node dev/clinical-safety-01a-integration-01/run.mjs
git diff --check
```

prepare exit0 (once). run cycle1 exit1/8PASS1FAIL; cycle2 exit0/9PASS. diff-check exit0. prepare intentionally refuses an existing runtime manifest; use its retained stage-owned environment for run. Each run verifies identity then creates a new child, migrates it and executes only:

```
node node_modules/jest/bin/jest.js --runInBand --runTestsByPath test/clinical-incident.integration-spec.ts --testNamePattern='I0[1-9]|I1[01]' --detectOpenHandles --openHandlesTimeout=2000
```

No forceExit. Final database `clinical_workflow_01_04e38ddc664b492099bfcedf05351255`, published endpoint127.0.0.1:59747, owner clinical_synthetic. Prior DBs unchanged. Migrations only initialize new child; no migration source edits or repeated historical compatibility acceptance claim.

## Evidence

- [Final execution](evidence/CLINICAL-SAFETY-01A-INTEGRATION-01/cycle2.log)
- [Final SQL/API cases](evidence/CLINICAL-SAFETY-01A-INTEGRATION-01/cases-clinical_workflow_01_04e38ddc664b492099bfcedf05351255.json)
- [Natural terminal/zero connections](evidence/CLINICAL-SAFETY-01A-INTEGRATION-01/terminal-clinical_workflow_01_04e38ddc664b492099bfcedf05351255.json)
- [Environment provenance](evidence/CLINICAL-SAFETY-01A-INTEGRATION-01/environment-clinical_workflow_01_04e38ddc664b492099bfcedf05351255.json)
- [Independent review](evidence/CLINICAL-SAFETY-01A-INTEGRATION-01/review.md)
- [Cycle1 failure retained](evidence/CLINICAL-SAFETY-01A-INTEGRATION-01/cycle1.log)

Warnings: existing pg concurrent-query deprecation, not a leaked-handle warning. No production change was needed. Nine cases are unique final coverage; prior runs, HTTP attempts and nested interleavings are not summed as extra tests. UI32, prior backend/Owner/Guest and migration compatibility remain historical, not new execution.

FULL_01A_ACCEPTANCE=PARTIAL; BROWSER_ACCEPTANCE=PENDING; FILE_OCR_LINEAGE=NOT_VERIFIED; correction/release not implemented; clinical/privacy approvals pending; G01 external-authority blocked; real-data/production release not authorized; Pilot blocked.
