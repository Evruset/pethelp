# UX-EXPERIENCE-03 — Clinical journey and Pilot UAT

2026-10-20 · **READY_FOR_HUMAN_REVIEW** for this bounded machine delivery. Whole Pilot readiness is **not granted**. [Acceptance](UX-EXPERIENCE-03-ACCEPTANCE.md) · [Gallery](evidence/UX-EXPERIENCE-03/index.html) · [UAT plan](PILOT-UAT-PLAN.md) · [Task cards](PILOT-UAT-SCENARIOS.md) · [Issue register](PILOT-UAT-ISSUES.md).

## Dependency and contract reconciliation

The five required02C gates are PASS from actual `guest-e2e-v4.json`, `privacy.json`, `expiry-runtime.json` and SQL readback. No previous request/33-record expiry or Guest journey was replayed. Current worktree/branch/HEAD remain `pethelp-product-uat-01` / `agent/product-uat-01` / `8dc349810480d253b363a262377494caecaba3a0`; pre-existing dirty work retained.

| Capability | Actual current PILOT_V1 contract |
|---|---|
| Clinic confirmation/FIFO, schedule, journal, appointment detail | SUPPORTED; canonical Booking Core/RBAC/location scopes reused |
| Vet branch list/detail and verified-Owner completion | SUPPORTED: scope guard permits completion, veterinarian capability plus active exact membership required. Guest clinical completion is unsupported. |
| Clinical draft/edit/publish/amend | SUPPORTED existing scoped veterinarian endpoints; draft hidden from Owner, publication immutable, amendments separate |
| Owner published history | SUPPORTED MVP `GET /v1/owner/pets/:petId/diary`; current ownership and published/result/visit context checked |
| Explicit medical-resource grant/revoke | SUPPORTED; selected resources only, current appointment/Owner/pet and exact vet scope |
| Personal doctor assignment | MISSING_CONTRACT; branch access is not personal assignment |
| File list/upload/download | DISABLED_BY_PILOT_V1 / LEGACY_COMPAT_ONLY; actual upload probe404, not activated |
| Patient registry UI | Existing feature disabled in this runtime; NOT_ACTIVATED, no fictitious registry data |
| OCR/provider interpretation | Outside this task/frozen; no OCR processing/provider activated |

Authority references: `backend/src/config/mvp-product-scope.guard.ts`, `auth/capability.ts`, `auth/owner-pet-mvp.controller.ts`, `booking-core/clinical-result.service.ts`, `veterinarian-visit-read.service.ts`, `appointment-medical-sharing.service.ts`. The initial scout's uncertainty was resolved by the actual Pilot guard, effective capabilities and MVP diary controller; endpoint presence alone was not treated as permission.

## Changes actually delivered

| Files | User-visible result |
|---|---|
| `ClinicWorkspaceHome.tsx` | Operational next-step guidance; confirmation is distinct from a conducted visit; authoritative counts/context preserved |
| `ClinicBookingJournal.tsx` | Pet/service search over loaded records of the selected day, with explicit loaded-page limits/counts; no unbounded reads, business sorting or FIFO change |
| `ClinicScheduleClient.tsx` | Initial full clinic-local calendar-day refresh fixes omission of past appointments when SSR's initial range begins at server-now. Slots/shifts/resource/doctor authority unchanged. |
| `VeterinarianVisitWorkspace.tsx` | Distinguishes branch workspace, consultation, clinician documentation, Owner-shared resources and publication. Publication dialog identifies patient/time/clinic/branch and uses canonical Dialog focus/busy handling. Save409/network retains editor content; dirty drafts cannot publish older saved text. |
| `app/globals.css` | Targeted clinical-detail stacking below canonical1024px. Existing higher-specificity workspace grid had overridden the responsive rule and made phone columns unreadably narrow despite zero outer overflow; the bounded specificity repair restores a single column. |
| Owner `PetDiaryScreen.tsx` | Actual publication timestamp distinct from visit occurrence; published-only context, historical-result caution, chronological clinical entries and immutable amendments; no fabricated facts/documents |
| Guest review / Clinic queue adapter follow-up | Canonical token references replace newly introduced spacing literals; short queue return label retains accessible name. No guest/API/identity/state behavior changed. |

Focused regressions extend journal search, stale/dirty draft publication, canonical dialog focus and Owner source/publication distinction. No backend schema/API/state-machine/auth policy or dependency added.

## Real integration and isolation

New database `owner_visual_polish_01_ux03_cc9473704dc749fca6cfc00f8f9b2f81`, `127.0.0.1:55518`, owner `polish`; empty migrated template and live identity checked before mutation.02C, retained acceptance databases, historical audit/outbox and all old requests remain untouched. No timestamp UPDATE, reset/reseed/drop/truncate or production data.

One actual Owner UI booking with an owned synthetic pet → receptionist FIFO confirm → real schedule booked slot → scoped vet context → clinical completion → draft/create/edit → contextual publication → Owner history/result → amendment. The separately seeded one-minute technical service/slot was real future availability; completion waited until the **actual DB clock passed its end**, without shifting time. Text explicitly says test-only/no medical conclusions. This proves software integration, not an actual consultation or clinical accuracy.

SQL/API readback ties one hold, appointment, visit, result and exact Owner/pet: hold/appointment COMPLETED, lifecycle null, result PUBLISHED/version3, one amendment, booked1/held0. Owner saw zero clinical entries while draft and one after publication. Exactly one accepted command each: create, confirm, complete, draft create, draft edit, publish, amendment, selected-resource grant, revoke — **9 successful mutations**. Related audit events occur once. Resource read fails before grant, succeeds only for the selected vet resource, fails after revoke; receptionist cannot publish/read clinical resources, foreign location denied. Owner retains the result after revocation. No Guest identity is claimed into medical history.

Legacy publication emits its existing outbox intent; workers/providers remain disabled except canonical expiry. No push/SMS/email delivery or new notification feature is claimed.

## Verification and visual evidence

-26 current Portal scenarios,7 Owner diary tests,25 backend scope/Pilot guard tests and7 canonical design tests pass across affected runs. Counts are unique scenarios, not one clean aggregate invocation. New dirty/conflicted publication and canonical busy-focus tests pass freshly. One independent read-only reviewer found the P1 publication defect; repair reviewed PASS/no remaining veto. Reviewer independently ran Owner7/7.
- Owner TypeScript, final standard Portal TypeScript and the supplementary source-only Portal check pass. A task-specific project excludes unstable generated Next route declarations; initial conventional typecheck hit incomplete generated files; generation recovered and the final standard check passed. Optimized Portal **compile-mode** build passes; full generate/deployment/production readiness remains NOT_VERIFIED. One launcher output-selection mistake was corrected and the task Portal restarted into separate `.next-ux03-preview`; build now uses explicit `.next-ux03-compile-final`, with no data impact.
-56 current live isolated responsive frames across eight surfaces×390/430/768/1024/1440/1920/2048; serious/criticalAxe0, outeroverflow0. Initial narrow Vet columns were found by visual inspection and repaired, not accepted merely for passing geometry. Earlier pre-repair frames are retained separately from current selected gallery rows. Current publication-dialog seven-width/focus proof is **UI_ONLY** mock rendering, distinct from actual publication evidence.
- Genuine Chrome tabs zoom200% measured720CSSpx/DPR2 for Admin/Vet/Owner;320px reflow and keyboard read navigation pass. Canonical dialog Escape/restore, all-controls-disabled Tab/programmatic-focus containment pass. Native AT not tested.
- Initial cold navigation timeout, mock timing/assertion races, blocked-upload404 expectation correction, and pre-repair schedule evidence remain documented. Resumes continue the exact existing phase; no successful real command is replayed. Historical before Clinic/Vet images are HISTORICAL_REPLAY from02 with different data/states; fresh-before coverage NOT_CAPTURED. No exact pixel parity or human comprehension verdict is inferred.

## Metrics, UAT and remaining decisions

Local warm single navigation samples are in `surfaces.json`; before baseline NOT_MEASURED, no p95/p99/load claim. Privacy-safe task event policy reuses `docs/design-system/UX-METRICS.md`: coarse role/task/stage/result and ephemeral journey only; no patient IDs, names, contacts, free text or secrets. Analytics dispatch/ingestion **NOT_IMPLEMENTED** because approved telemetry authority/pipeline is absent. Proposed boundaries: discovery→accepted; queue task→authoritative decision; correct appointment identified; draft saved→published; recoverable error→fresh authorized continuation; explicit abandonment. Human understanding/abandonment denominators and baselines remain unmeasured.

UAT pack provides13 task cards across Owner/reception/vet, blank observation/defect fields, supported contracts and objective criteria. HUMAN_UAT/PO visual and clinical acceptance PENDING. Unresolved P1 decisions: early/future completion policy, branch-shared versus personal assignment operating contract, actual participant/clinic/native/provider/production gates. File documents and disabled registry remain explicit capability limits. Do not declare Pilot READY from this rehearsal.

## Local previews / reproduce

Node22: `node dev/ux-experience-03/start.mjs` reuses this task runtime without seeding or commands. Owner http://localhost:8118 · Portal http://127.0.0.1:8351 · API health http://127.0.0.1:3338/health · Gallery http://127.0.0.1:8352/index.html. Roles require existing private synthetic sessions; no credentials are included in this pack. One-shot scenario scripts are guarded: inspect phase/state before resume, never rerun create/clinical mutations.02C previews remain separate.

No Git commit/push/PR/merge, deploy, Jira/Confluence write or destructive database operation. Efficiency **INEFFICIENT**: two bounded read-only agents (one scout, one reviewer), zero parallel writers, but avoidable harness/build-output repairs and repeated affected checks exceeded the planned complex call budget. Discovery was frozen; only existing delivery/validation streams were completed. No token estimate invented.
