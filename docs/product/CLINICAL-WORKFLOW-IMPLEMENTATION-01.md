# CLINICAL-WORKFLOW-IMPLEMENTATION-01

2026-10-21 · **IMPLEMENTED_AND_VERIFIED_IN_ISOLATION / READY_FOR_HUMAN_REVIEW**. Synthetic local environment only. This is machine delivery, not clinical UAT, normative acceptance or release readiness.

[Authorization](CLINICAL-WORKFLOW-IMPLEMENTATION-01-AUTHORIZATION.md) · [Acceptance and gates](CLINICAL-WORKFLOW-IMPLEMENTATION-01-ACCEPTANCE.md) · [Actual evidence gallery](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/index.html) · [API contract](CLINICAL-WORKFLOW-IMPLEMENTATION-01-API.md) · [Fixture operations](../../dev/clinical-workflow-01/README.md).

## Delivered behavior

Clinic confirms through canonical Booking Core, then assigns a verified veterinarian. The assigned veterinarian explicitly verifies the patient and starts a stable IN_PROGRESS encounter. A visit-bound draft can be created, saved and edited during the consultation. Completion is an independent command; publication is another explicit command available only after normal completion. Owner diary exposes published information only.

Booking request, appointment, clinical visit and clinical document retain separate authoritative states. A result may remain outstanding after completion; administrative oversight shows responsible doctor, age and manual escalation without clinical text or an invented publication deadline. Owner detail states truthfully that the result is pending and directs timing questions to the clinic.

Before start, an authorized receptionist/administrator can assign or reassign with version and reason. After start, only a current administrator may initiate/cancel a transfer, and the receiving veterinarian must accept it. Pending transfers reveal operational metadata only. After completion, narrow document delegation leaves historical treatment assignment intact. Original document authorship remains fixed; revisions record actual editors. Revoked membership and downgraded administrator membership invalidate authority even with retained JWT claims.

Early completion records the actual end. A legitimately started consultation can overrun without automatic completion; the same verified clinician cannot start another active encounter. INCOMPLETE records its reason and actual end, preserves the draft, and disables subsequent clinical editing/publication pending the separate clinical policy. Target NO_SHOW requires the planned end to have passed and no started visit. Completion, incomplete and no-show retain booked occupancy. Started encounters cannot be cancelled/rescheduled to release capacity.

Patient attestation binds authenticated clinician, appointment, patient and assignment generation; the server checks current permissions, immutable bindings, restrictions, expiry, version and database clock. This is D04.1 prevention, **not completed D04.2 containment**. Medical-history sharing/consent remains independently enforced.

## Schema and rollout

New forward migration: `backend/migrations/node-pg/1719810000000_add_clinical_workflow.js`. No previously applied migration was edited. It adds verified identity links, assignments/history, attestations, transfers, delegation, escalation and editor provenance, extends existing visits, and installs immutable-context/publication guards. Unique visit/appointment and active clinician protection plus a global user interval exclusion protect concurrency across catalogue identities/locations. Applied migration has no destructive clinical DOWN.

Legacy COMPLETED rows retain IDs, authorship, published text, amendments, diary provenance, audit/outbox and **NULL actual-start evidence**. A populated predecessor fixture was migrated; 77 migration records, repeated up, checksums and negative constraints passed. Real HTTP legacy detail/result/Owner diary reads returned 200 with the feature disabled and no admission marker. See [migration evidence](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/migration-compatibility.json) and [legacy reads](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/legacy-read.json).

Target clinical writes require all of: `CLINICAL_WORKFLOW_01=true`, `NODE_ENV=test`, `MVP_SCOPE_PROFILE=PILOT_V1`, exact loopback database prefix, and an explicit synthetic DB environment marker with admission ready. Migration does not create that admission. Only the isolated fixture admits the workflow after guards are present. Persisted target assignment/policy prevents bypass through old completion/result routes even if the flag is subsequently disabled. Historical readers continue under their existing permissions. No production flag, deployment or real staffing verification was enabled.

## Actual changes attributable to this goal

This list describes task edits, not ownership of the whole dirty worktree. Many listed existing files already contained unrelated uncommitted work; it was preserved.

| Area | Actual files |
|---|---|
| Schema | `backend/migrations/node-pg/1719810000000_add_clinical_workflow.js` (new) |
| Workflow | `backend/src/booking-core/clinical-workflow.service.ts`, `clinical-workflow.controller.ts`, `clinical-workflow.service.spec.ts` (new); `booking-core.module.ts` |
| Existing clinical and booking guards | same directory: `clinical-result.service.ts`, `clinical-result.controller.ts`, `appointment-lifecycle.service.ts`, `appointment-lifecycle.controller.ts`, `booking-security.service.ts`, `veterinarian-visit-read.service.ts`, `veterinarian-visit-read.controller.ts`, `veterinarian-visit-read.service.spec.ts`, `clinic-portal.service.ts`, `clinic-portal.controller.ts` |
| Owner backend and schema export | `backend/src/auth/owner-appointments.service.ts`; `backend/artifacts/openapi/swagger.json` |
| Real integration | `backend/test/clinical-workflow.integration-spec.ts` (new); exact fresh-fixture guard extension in `backend/test/guest-booking.integration-spec.ts` |
| Clinic/Vet UI | `apps/clinic-portal/components/clinical/ClinicalWorkflowPanel.tsx`, `ClinicalTasks.tsx` (new); existing `components/appointments/ClinicAppointmentDetail.tsx`, `ClinicBookingJournal.tsx`; `components/schedule/ClinicScheduleClient.tsx`; `components/veterinarian/VeterinarianVisitWorkspace.tsx` |
| Portal API adapters | `apps/clinic-portal/lib/api/veterinarian-visits.ts`, `clinical-result-bff.ts`, `clinic-schedule.ts`; new `app/api/clinic/[clinicId]/locations/[locationId]/appointments/[appointmentId]/clinical-workflow/route.ts` and `clinical-tasks/route.ts`; existing appointment `[action]` route |
| Owner UI | `apps/owner-app/src/appointments/appointments-api.ts`, `OwnerAppointmentsScreen.tsx`, `appointments-api.test.ts` |
| Local tooling | `dev/clinical-workflow-01/` scripts, Compose and browser zoom extension; `.gitignore` protections and isolated Next build directory configuration in portal `.gitignore`/`tsconfig.json` |
| Delivery | This document, AUTHORIZATION, ACCEPTANCE, API document, fixture README, evidence directory; additive checkpoints in current-state, design-system migration ledger and UAT scenario pack |

The precise generated evidence inventory is in the gallery. Local credential manifests and browser profiles are ignored and are not delivery artifacts. No new product runtime dependency was introduced; focused harnesses use installed PostgreSQL, Playwright, Axe and Ajv tooling.

## Execution and findings

C3/R3, complex budget. Initial reconciliation used the named REV2/UX/UAT/current-state contracts and affected services. Root was sole writer. The authorized skill supplied two independent read-only technical reviews (`safety_review`, `contract_review`, inherited models; model identifiers not independently recorded). The second review caught the retained-admin-JWT/current-receptionist-membership gap; current locked admin membership is now required before transfer/cancellation and replay. Both HTTP downgrade negatives pass. No remaining technical veto in the reviewers' bounded scope. Review is not PO/clinical/normative acceptance.

Docker initially returned code 1. Work continued on source only; no alternate PostgreSQL was used. After the user started Docker, the explicitly requested new Compose project/volume and empty child databases were used instead of retained acceptance infrastructure. Each mutating harness verifies exact owned endpoint, database, owner and synthetic marker. No database was reset/dropped, no Docker prune was used, and no existing unrelated process was restarted. Two guarded restarts of this task's own API loaded reviewed fixes; no alternative Docker strategy.

Implementation repairs addressed proof DTO shape, replay after proof expiry under current authority, independent delegate membership, authoritative schedule occupancy, version parsing, recoverable request context and current administrator role. Harness repairs addressed expected HTTP status, boundary fixture overlap, stale UI readiness and resize readiness. An overlapping design-system negative probe temporarily caused a portal typecheck missing-file error; sequential retry passed. A measured 390px Owner overflow was a pre-settlement resize measurement: after settling, seven-width geometry and Axe pass without a product change. Earlier failed attempts remain in local logs; evidence records final successful scenarios, without counting retries as additional test coverage.

Efficiency: **INEFFICIENT**. More than two repair cycles and the complex file/command budgets were exceeded. The extra work consisted of demonstrated authority/race/recovery repairs, real DB migration and compatibility checks, focused regression and browser evidence; this does not waive the skill's efficiency threshold. Exact cumulative discovery/tool/test-call counts and token usage are unavailable after context compaction and are not invented. Two review agents; two own-API restarts; no full repository test-suite run. Successful unrelated gates were retained; relevant failed/changed checks were rerun. The final portal typecheck was retried only because the concurrent probe invalidated its preceding run.

## Evidence and local entry points

[Checks with commands, exit codes and counts](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/checks.json). Node22 is required by the local tooling; see fixture README. Logs are retained in `/tmp/clinical-workflow-01-*`; credential-free JSON and screenshots are the durable evidence.

- Clinic: <http://127.0.0.1:8359> (authenticated synthetic session required).
- Owner: <http://localhost:8129> (authenticated synthetic session required).
- API: <http://127.0.0.1:3349>; backend restarted from the final reviewed build.
- [Browse screenshot sequences and 56 responsive cases](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/index.html).
- [Actual SQL readback](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/browser-sql-readback.json): normal completion was early, published exactly once to diary; incomplete retained DRAFT/NULL completed_at and original author; no-show created no visit/result; all three booked counts stayed 1; replayed escalation produced exactly one record/outbox for its key.

Command attempt counts in checks/browser JSON include deliberately rejected/stale requests and earlier preserved attempts. They are not counts of independent test cases. Two distinct escalation commands were issued during harness repair; the final replay's key has exactly one event, not a claim of one escalation overall. Schema parity samples 36 persisted successful responses across eight workflow command kinds plus live overview/tasks; cancel-transfer success response is schema-exported but not in that sample.

Branch remains `agent/product-uat-01`; HEAD remains `8dc349810480d253b363a262377494caecaba3a0`. Index empty at final inspection. No staging, commit, push, merge, PR, deployment or remote write was performed. Existing dirty work and historical decision/evidence artifacts were preserved.

## Remaining boundaries

No known unresolved P0/P1 defect in this bounded implementation after focused checks and reviews. This is not a guarantee for untested interleavings or full application accessibility. P2 verification debt: native accessibility, screen-reader/device testing and broader design-system adoption remain outside the demonstrated browser evidence; no human usability/clinical/visual acceptance is asserted.

`G01 = BLOCKED_EXTERNAL_AUTHORITY`: external normative reconciliation remains unresolved (Confluence 131074/2686977/786453 previously suspended; no approval invented). `D04.2 = NOT_APPROVED / NOT_VERIFIED`; full wrong-patient containment, correction authority and incident procedures are not implemented as approved policy. `REAL_CLINICAL_PILOT = BLOCKED`, real medical data and production release **NOT_AUTHORIZED**.

Next bounded goal: reconcile authoritative G01 requirements and obtain the separate D04.2 clinical policy decision, then specify its isolated implementation/verification slice. Existing D01.1–D03.4/D04.1 development authorization needs no renewal.
