# Clinical workflow API — isolated target contract

2026-10-21. Source of truth: Nest controllers/services and [generated OpenAPI](../../backend/artifacts/openapi/swagger.json). [Authorization](CLINICAL-WORKFLOW-IMPLEMENTATION-01-AUTHORIZATION.md). All target writes remain test-only and require explicit synthetic admission.

`GET|POST /v1/clinic/{clinicId}/locations/{locationId}/appointments/{appointmentId}/clinical-workflow`.

POST requires UUID `Idempotency-Key`, UUID `X-Correlation-ID`, integer `If-Match` (canonical decimal, optionally quoted), and a closed action-specific JSON body. Returns HTTP200. If-Match is assignment generation (0 for initial assignment), except complete/incomplete/escalate use visit version. Current authority is rechecked inside the transaction before idempotent replay. Same key with changed semantic payload conflicts; genuine replay returns the original outcome even after proof expiry, provided current read/command authority still permits it.

| Action | Body in addition to action | Current authority / result |
|---|---|---|
| assign | linkId, reason | Exact active receptionist/admin; verified eligible doctor/shift/interval; before start; generation advances and history appends |
| attest | petId | Current assigned/delegated veterinarian; returns petId, attestationId, assignmentGeneration, expiresAt |
| start | patientProof | Assigned veterinarian; database now inside planned interval, shift covers actual start, no other active encounter; creates stable visit |
| complete | patientProof | Current veterinarian; IN_PROGRESS → COMPLETED; separate from publication |
| incomplete | patientProof, incompleteReason, optional explanation | Current veterinarian; IN_PROGRESS → INCOMPLETE; actual end and preserved draft |
| transfer | kind, linkId, reason | Current DB administrator AND JWT admin; HANDOFF while active, DOCUMENT_DELEGATION after completion; pending grants no text access |
| accept | transferId, petId | Verified receiving veterinarian; current scope/generation; authority changes atomically |
| cancel-transfer | transferId, reason | Current DB administrator AND JWT admin; current pending transfer only |
| escalate | reason | Active receptionist/admin; current terminal visit with unpublished result; manual operational record |

`patientProof` contains exactly `{petId, attestationId, assignmentGeneration}`; `expiresAt` is returned metadata and must not be copied into proof. Reasons have length3–500. Incomplete reasons: OWNER_LEFT_EARLY, CONSULTATION_INTERRUPTED, EXAMINATION_NOT_POSSIBLE, OTHER_CLINICAL_INCOMPLETE; the last requires explanation. No client-supplied actual timestamps or patient reparenting.

GET returns operational context and the four lifecycle projections, current versions, valid assignment options and administrative age/escalation metadata; it does not return draft text. `GET /v1/clinic/{clinicId}/locations/{locationId}/clinical-tasks` returns an allowlisted role-specific pending acceptance inbox for a vet, or unassigned/unpublished oversight for reception/admin. Historical medical consent remains independent.

Existing clinical-result create/update/publish/amendment routes are retained. Target requests carry patient proof and use existing result version/idempotency conventions. Draft creation/editing is allowed during IN_PROGRESS; publish requires COMPLETED and immutable current patient context. INCOMPLETE writes/publication are denied until separate policy approval. Published source and amendments remain immutable; actual editor provenance is recorded independently of original author. Raw clinical text is excluded from new workflow audit/outbox.

400 = malformed command/proof/version; 403 = role/scope denial where established; 404 = concealed unavailable context/identity/authority; 409 = state/version/idempotency/eligibility/admission conflict. Legacy Booking Core/lifecycle error conventions, including422, remain where already defined. A denied access response must not expose another patient's content or denial details.

Portal BFF forwards bounded bodies, proof and concurrency headers; clinical permissions are server authoritative. UI preserves unsaved text on network/409 failures, requires explicit stale-version resolution, and repeats an uncertain workflow request with its original body/key. Completion and publication have separate controls. Published content reaches Owner through the existing diary projection only.

[Parity evidence](evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/openapi-parity.json): generated closed command unions/header checks, malformed proof/required explanation checks, 36 persisted real successful responses across eight command kinds and two live metadata GET schemas. This bounded check is not exhaustive validation of every legacy endpoint/consumer or the unsampled successful cancel-transfer response.
