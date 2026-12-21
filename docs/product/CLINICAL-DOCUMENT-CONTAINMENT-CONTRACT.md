# VetHelp — Clinical and document containment contract

2026-10-26 · Revision1 · **PRODUCT_POLICY_APPROVED / TECHNICAL_PROPOSAL_FOR_REVIEW**.

## Authority and scope

Source of product authority: Product Owner's explicit decision in this conversation on2026-10-26. The seven approved product requirements are captured below. This document records that approval for the named policy only; it does not imply approval of every proposed schema/API/authority detail.

| ID | Approved product requirement |
|---|---|
| PO01 | Clinical restriction covers reliably linked consultation documents and their derivatives. |
| PO02 | Any medical document can be independently restricted by its own identity, whether or not it has a clinical source link. |
| PO03 | Document restriction covers content, metadata, filenames, download, sharing, catalogues, diary projections, OCR results/candidates/review history. |
| PO04 | Future clinical-document derivatives require reliable persisted source-result linkage; manual copies are not automatically linked. |
| PO05 | Historical unlinked documents may be restricted independently; original bytes, authorship, history and evidence are preserved. |
| PO06 | Unrelated medical information remains accessible. |
| PO07 | Administrators/responders receive no additional medical-read authority. |

**Authorized now:** bounded technical contract preparation and independent review. **Not authorized now:** product implementation, migration execution, new runtime fixtures/tests or broader access. Synthetic implementation requires a subsequent explicit bounded authorization. Clinical Safety and Privacy/Legal approvals remain mandatory and pending. Correction, access restoration/release, real medical data, Pilot and production release remain unauthorized. G01 remains BLOCKED_EXTERNAL_AUTHORITY.

Baseline: [File/OCR closure](CLINICAL-SAFETY-01A-FILE-OCR-CLOSURE.md), [its acceptance](CLINICAL-SAFETY-01A-FILE-OCR-CLOSURE-ACCEPTANCE.md), [consolidated acceptance](CLINICAL-SAFETY-01A-CONSOLIDATED-ACCEPTANCE.md). Existing independent documents/OCR are readable in isolated tests; no supported clinical→document linkage was established. Existing clinical-result containment is reused. This contract does not retroactively mark those gaps verified or alter prior reports.

## Two authoritative restriction roots

Proposed invariant for document D:

`deny(D) = active_document_restriction(D) OR any_active_clinical_restriction(authoritatively_linked_sources(D))`

Normal Owner/pet/current membership/scope/consent authority remains necessary in addition to unrestricted status. An allowed parent does not override a document restriction; an unrestricted document root does not override an applicable clinical restriction. Restricting D does not restrict its source visit, sibling documents or other pet data. If both causes exist, removing one cause could not make the other disappear; removal itself is outside this contract.

Root is stable pet_document identity, not filename, storage path, share ID, OCR result ID or content similarity. Document restriction survives feature flags/profile switches, share revocation/regrant and replay. All derivatives resolve to their authoritative document root; direct child identifiers must not bypass root admission. A broken/mismatched declared lineage fails closed for that resource without blocking unrelated documents. A legacy document with no asserted clinical source remains independently gateable; absence of a link alone must not label all historical documents restricted.

A successful restriction means atomic durable state/generation plus audit/outbox, not just an application flag or a queued event. New content admission after commit must deny; authorization admitted before restriction may already have delivered or have bytes in flight. No remote recall or guarantee of deleting external/offline copies is made.

## Proposed persistence and provenance contract

These are logical records for later design review, not implemented tables or migration authorization.

| Logical record | Minimum requirements |
|---|---|
| Document restriction root | Stable document ID, monotonic document restriction generation, persisted effective independent restriction state. No mutation of source file/hash/owner/pet/authorship. Authoritative records prevail over cached projections. |
| Append-only document restriction evidence | Document/incident-or-operation identity, current actor and scoped authority reference, bounded reason code, version/generation, correlation/idempotency identity and timestamps. No medical text, filename, raw bytes or OCR text in generic logs/events. No automatic TTL/release or incident-close restoration. |
| Clinical-document source association | Persisted source visit/result identity (and amendment identity if applicable), document identity, producer identity/version and creation operation, immutable source revision/content identity plus document byte-version/hash identity. Enforce owner/pet/clinic/location consistency where applicable and current source admission at creation. |
| Document descendants | Existing document→byte version→OCR job/attempt/result→candidate→review tuple identities remain explicit and immutable. OCR result ID never substitutes for clinical result ID. Derived copies/alternate stored representations must retain the same restricted root or an enforceable parent path. |

For a supported future derivative producer, source association and publication of the new document must be atomic; a crash may not publish an unlinked clinical derivative. Producer must not accept arbitrary client-supplied “trusted source” IDs without current authority and cross-identity verification. The source and exact byte/content version must be identifiable; changed source revision cannot silently relabel an old file. Multiple-source cardinality/representations require explicit resolution before implementation; if supported, any restricted parent denies the document.

No content/filename similarity matching, automatic clinical reparenting, historical guessed backfill, source deletion or author/time rewriting. Manual uploads retain their actual upload provenance and can be independently restricted. Later historical source association, if desired, requires its own reviewed workflow/authorization; it is not silently included here. Future-source linkage is a contract for actual future producers, not permission to add a result exporter now.

## Enforcement matrix

| Surface | Required behavior when document root or applicable clinical source is restricted |
|---|---|
| Direct document metadata and bytes | Ordinary content endpoints conceal resource with normalized denial, no name/MIME/date/URL/hash/content leakage in error payloads. No includeRestricted escape hatch. Legal evidence access, if ever needed, is separately approved, audited and not created by this slice. |
| Owner/Clinic sharing catalogue and current view | Filter restricted IDs, filenames, labels and references before ordering/pagination/limit/counts. Preserve unrelated eligible resources. Active consent/share cannot override deny. |
| Share create/revoke/replay responses | Revalidate current authority and current restrictions; historical success cannot replay old sensitive refs. Preserve command identity/effects and audit provenance while producing a currently filtered disclosure DTO. Revocation must remain possible without revealing restricted content. No new authoring access from a stale command. |
| Owner diary projections | Filter restricted DOCUMENT metadata/URLs and associated descendant representations in every projection; clinical RESULT/AMENDMENT controls remain intact. No link identifying another patient/incident. Any neutral availability message/placeholder is subject to wording/privacy decision below, not automatic ID disclosure. |
| OCR read/enqueue/retry | Resolve document root and linked clinical roots before serving extraction/job/candidate metadata or admitting work. Historical results with workers off remain protected. Denied inputs do not reach a provider. |
| OCR worker/provider completion | Recheck authority/source/restriction/generation before invocation and before accepting a late result. Previously admitted provider work cannot be recalled; late completion cannot republish/read-enable restricted content. Preserve existing immutable byte/extraction evidence; whether a late result is retained privately or not admitted must be explicitly decided before implementation. |
| OCR candidate/review/history/mutation/replay | Apply root gate before original/corrected text, revisions/identities and replay content. Owner confirmation is not clinical authority or incident override. Existing independent review provenance remains retained. |
| Clients and cached projections | After an authoritative restriction/denial is processed, invalidate affected document/child state and request generation so late responses cannot restore content/metadata/actions. Preserve unrelated data and authorized unsaved work on recoverable network failure. Reopen/focus/reconnect must revalidate applicable existing client paths. No push/offline purge SLA is invented. |
| Legacy/profile/storage paths | Existing PILOT legacy route blocks remain. Active Clinic DOCUMENT and OCR exceptions receive the same authoritative root gate. Direct storage URLs must not provide unguarded retrieval. Hashes and storage keys remain internal where they reveal resource identity. |

Proposed ordinary response semantics: direct absent/unauthorized/restricted resource concealed404 where compatible with current contract; role-level403 remains role denial; lists filtered200; command CAS/idempotency conflicts remain409. Exact endpoint response/header/DTO changes require contract review before implementation and cannot broaden metadata visibility.

## Concurrency, replay and preservation

Authoritative root admission must linearize with both clinical and document restriction. Reuse existing clinical-source leases, add stable document-root leases and compose them without lock inversion. Proposed global ordering: clinical roots in stable ID order, document roots in stable ID order, then affected child/share records. Current OCR job→pet→document ordering, storage I/O boundaries and share/root ordering need explicit reconciliation before writing code; this proposal is not proof that appending one lock is safe. Do not hold one ordering in an alternate producer/replay path.

Scope/current authority, root state and generation must be checked in the same controlled admission as content/grant/replay. Listing materializes an allowed set before LIMIT/counts; later statements cannot re-add denied resources. No unbounded scan/transaction design is implicitly approved. Document linkage creation must serialize with parent restriction: derivative creation after parent restriction denies; prior admitted creation may finish, but subsequent retrieval denies through the persisted link. Future release is out of scope.

Same-key/same-request retry after current authority recheck has exactly one persisted restriction/event effect. Changed payload/stale generation conflicts; an old replay cannot disclose currently restricted refs. Loss of network response must not be mistaken for rollback or cause a second restriction. Append-only evidence/source/grants must not be rewritten to simulate safety. Audit authorizes evidence of admission, not proof of complete client viewing.

## Authority and unresolved approval gates

PO01–PO07 settle the product policy. The following finer decisions remain explicit blockers to a concrete implementation contract where applicable; do not infer clinical/privacy approval from this document.

| Decision | Required authority / requirement |
|---|---|
| Who can report/restrict independently owned or shared documents, including historical/cross-clinic sources | Clinical Safety + Privacy/Legal + Product/Security: named roles, resource scope, grant issuing/revocation/expiry and current authority checks. No automatic Owner self-restriction/admin/responders grants invented. Restriction authority stays separate from medical read. |
| Minimal incident/evidence DTO, reason taxonomy, Owner availability wording, retention/disclosure handling | Clinical Safety + Privacy/Legal; minimized metadata, no clinical text or patient linkage through command/reason/audit DTOs. |
| Clinical association cardinality, immutable revision semantics, permitted producer | Product + Clinical Safety + Architecture/Privacy; no generic exporter/importer/association feature implicitly added. |
| Worker late-result retention vs non-admission, provider cancellation boundaries | Security + Privacy/Legal + Clinical Safety; preserve existing immutable evidence without re-exposing, specify no external-provider claims for synthetic tests. |
| Client known-denial boundary and already-mounted/offline disclosure procedure | Product + Clinical Safety + Privacy/Legal; no fabricated purge SLA or remote deletion. |
| Synthetic implementation entry | Explicit later authorization naming phase, permitted schema changes, capability model, fixtures, test scope, repair budget and excluded operations; no real-data admission. |

Clinical Safety/Privacy approvals stay PENDING. G01, human clinical UAT, restoration/correction/release and operational readiness remain separate gates. An absence of human signoff does not prevent writing this proposal, but implementation may not silently choose unresolved authority/policy.

## Proposed bounded implementation sequence, not launched

1. Resolve the blocking authority/DTO/worker decisions and approve the precise synthetic contract. Prepare focused additive schema/API plan for document root/evidence only; no migration file or DB execution in this task.
2. Separately authorize document-identity restriction plus full existing document descendant disclosure closure, current grants and replay/locks/client fences. No universal provenance engine or new upload/export product feature.
3. Define enforceable clinical-source association/creation barrier for actual future producers. Do not mark inheritance implemented merely because a test manually inserted a relationship; a supported producer/contract and persisted constraint are required. If the source producer is deferred, label inherited-derivative runtime coverage NOT_IMPLEMENTED/NOT_VERIFIED, and do not close full two-level acceptance.
4. Execute only new affected synthetic cases and affected type/component checks; reuse prior RESULT/AMENDMENT/U/R06 evidence within its scope. Independent security review precedes a new consolidated acceptance decision. LEVEL2 remains PARTIAL until required paths genuinely close; LEVEL3 remains BLOCKED.

## Future acceptance matrix

These are acceptance requirements, **NOT EXECUTED** in this documentation task.

| ID | Required evidence in later authorization |
|---|---|
| DC01 | Historical unlinked document independently restricted by exact ID via real authorized command; source bytes/author/time/history intact, generation/audit/outbox exactly once. |
| DC02 | Every direct metadata/download, Owner/Clinic catalogue/diary, share current/create/revoke/replay output excludes restricted IDs/names/URLs/content; filter-before-LIMIT and unrelated control preserved. |
| DC03 | OCR results/candidates/review history/read/mutation/replay inaccessible through any child ID after root restriction, including retained results/workers off; wrong owner/pet/candidate normalized denial. |
| DC04 | Current membership/grant/scope/expiry/revocation and old-token negatives; admin/responders gain no medical read; restriction capability alone cannot serve evidence text. |
| DC05 | Both real PG orderings for document restrict vs byte admission/share read/list/revoke/OCR read/review/worker completion; no deadlocks/hanging tasks, explicit terminal exit and no forced success. |
| DC06 | Genuine supported clinical derivative source linkage persisted atomically with exact revision/bytes; parent restriction denies inherited access, including new derivative creation races. Independent restriction additionally denies even with unrestricted parent. Multiple causes use OR. |
| DC07 | Manual copy remains unlinked unless an authorized explicit association exists; independent restriction works; no guessed linkage/backfill and no blanket sibling/pet denial. |
| DC08 | Actual known client denial processed, then genuine earlier document/OCR response released and settled, final UI absent; distinguish controlled buffered transport from persistent TCP. Preserve recoverable authorized local edits and unrelated state. |
| DC09 | Same-key replay/changed payload/stale generation/commit-response-loss; current restriction filters response without duplicating persisted effect or deleting historical evidence. |
| DC10 | Existing PILOT disabled routes remain blocked and active exceptions are guarded; independent controls, row/byte hashes and immutable clinical source/grants retained. Actual synthetic provider scope/byte extraction truthfully labelled. |
| DC11 | Focused tests/type checks/diff and one read-only security review; all route coverage and exact natural exits recorded. No full01A/Pilot inference from isolated PASS. |

## Preparation result

Documentation-only contract. Product policy PO01–PO07 approved; technical design proposed, human clinical/privacy decisions pending, implementation NOT_AUTHORIZED in this turn. Existing evidence reused; no new runtime/test proof. Independent read-only technical/security review `/root/document_contract_review`: **PASS**, no mandatory clarification; reviewed this contract and FILE-OCR-CLOSURE acceptance, no edits/tests/runtime mutations. Future acceptance remains NOT EXECUTED. Local links and git diff --check PASS. Efficiency EFFICIENT: one documentation pass, one reviewer, zero implementation/repair/runtime cycles. Source, branch/HEAD/index and pre-existing work preserved; no external writes/commit/deployment. Adaptive-orchestrator applied with targeted continuation reads; no broad discovery or runtime commands.
