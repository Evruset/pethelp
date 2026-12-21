# CLINICAL-UX-STATE-01

2026-10-22. **PASS — focused clinical editor state fix**, not full01A acceptance.

## Cause and implementation

The outer context loader cleared data before receiving the refresh response, and its foreground error handler cleared it again. That unmounted draft/amendment state during recoverable network failures. Retaining only the draft textarea would not have protected amendment input or stale authority transitions.

The last verified context now remains mounted while a separate refreshing/error state runs. Successful responses atomically replace verified fields; recoverable failures keep local text and show retry. A successful same-context refresh revalidates result data without replacing dirty input. Version409 retains local and server conflict context, blocks stale publication and requires explicit reconciliation. If the authoritative result becomes PUBLISHED, dirty draft remains readable for comparison, immutable-result mutations stay blocked, and accepting the server version is explicit, including status-only publication transitions.

The parent owns authority/context and patient proof; the keyed child owns its result snapshot, local text and pending clinical requests. The outer key isolates appointment/clinic/location/session changes. Patient/visit/assignment identity changes inside the appointment reset the editor and require fresh patient proof. Responses from unmounted editors and obsolete parent commands cannot invalidate the fresh context.

Known401/403/404 is a separate terminal path: revoke latch and generation invalidate requests; result/amendment/text/ref/pending state is cleared and editor actions disappear into neutral unavailable UI. Clearing does not depend on another fetch. A late successful read/save cannot restore content. No medical text is stored in localStorage/sessionStorage, and no new shared clinical store was added.

## Scope and files

Production change: `apps/clinic-portal/components/clinical/ClinicalWorkflowPanel.tsx` only.

Focused verification:
- `apps/clinic-portal/playwright.clinical-state.config.ts`
- `apps/clinic-portal/tests/component/clinical-ux-state/harness.ts`
- `apps/clinic-portal/tests/component/clinical-ux-state/editor-state.spec.ts`
- `apps/clinic-portal/tests/component/clinical-ux-state/ui-denial.spec.ts`

Delivery: this report, `CLINICAL-UX-STATE-01-ACCEPTANCE.md`, evidence directory and one concise `docs/ai/current-state.md` checkpoint. Result BFF and real closed readback parser were inspected; neither changed. Historical acceptance reports remain unchanged.

## Verification model and limits

Playwright mounts the exact production component compiled in memory with installed React19/ReactDOM and StrictMode. Native browser DOM/Response/crypto execute in Chrome via an intercepted HTTPS component document; no server, preview, backend, DB or credentials are required. Auth context, incident panel and visual primitives are explicit test stubs. Response fixtures use actual closed result/amendment contracts and pass the production readback parser before component mount. This is rendered component testing, not an application/BFF integration or E2E acceptance claim.

Tests assert rendered authorized textareas before entering text. Denial assertions check sensitive content and actionable controls are absent, not merely an error notice. Deferred responses signal entry, are explicitly released and awaited inside React.act before final DOM assertions; no arbitrary sleep is used as proof. Pending handles are per-test browser pages and explicit component unmount cleanup. Screenshots/video/traces are disabled.

Final **32 unique focused cases PASS**, exit0. TypeScript exit0; git diff --check exit0. One read-only reviewer PASS after repairs. See [acceptance](CLINICAL-UX-STATE-01-ACCEPTANCE.md) for U01–U12 mapping, exact commands, historical failures and evidence.

## Execution and preservation

One initial implementation pass, **2/2 bounded repair cycles**. Initial command-path mistake produced “No tests found”; corrected within harness setup. Initial actual suite10PASS17FAIL because the intercepted HTTP origin lacked native crypto.randomUUID, so attestation/mutations never ran. Repair1 corrected HTTPS/session fixtures and two review-confirmed production edges;30PASS. Repair2 closed status-only publication reconciliation and old attestation response isolation;32PASS. Earlier runs are not additional coverage.

Efficiency: **ACCEPTABLE** for this security-sensitive focused slice (C3/R3, complex45-call budget; no scope expansion). Four discovery batches, seven test/typecheck invocations including the no-test command; one reviewer, two repairs, zero Docker calls/retries, zero new E2E environments. Successful tests/typechecks were repeated only after relevant source/test changes. Exact token usage and tool-call telemetry are not supplied, so no invented counts. Known-file continuation only; no repo map/RAG or full suite. Extra checks addressed confirmed data-loss/context-isolation defects.

Branch `agent/product-uat-01`; HEAD `8dc349810480d253b363a262377494caecaba3a0` unchanged, index empty. Preexisting dirty statuses retained; no stage/commit/push/merge/deploy/reset. Existing DBs/previews, previous clinical evidence, backend, BookingCore and migrations untouched. No real medical data, external writes, correction or restriction-release implementation.

No unresolved blocker remains in this focused editor scope. Prior full01A PARTIAL and sharing/browser/file/OCR limitations are not closed here. D04_2_CLINICAL_APPROVAL=PENDING; PRIVACY_LEGAL_APPROVAL=PENDING; G01=BLOCKED_EXTERNAL_AUTHORITY; REAL_MEDICAL_DATA=NOT_AUTHORIZED; PRODUCTION_RELEASE=NOT_AUTHORIZED.
