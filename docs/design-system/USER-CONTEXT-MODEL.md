# User context model
Initial design hypotheses; no participants were interviewed for this goal.

| Context | Validated product requirement | Observed implementation / required interaction | Hypothesis / open research |
|---|---|---|---|
| Public guest | PO2026-10-18 approves account-free discovery and request | PublicHome, both discovery paths, minimal form, real receipt result; account optional afterward | Do service terms and indicative price support useful comparison? Measure task success, not assumed personas |
| Registered Owner | Existing ownership/medical access remains protected | Explicit selected pet, repeat discovery, own history; source labels distinguish Owner input from clinician publication | Can multi-pet owners recognize active pet without repeated navigation? |
| Anxious Owner | Accurate calm next action; no triage capability | Short pending/error explanations, no false reassurance/urgency/scarcity; emergency cannot be inferred from a click | Which wording explains uncertainty calmly? Participant comprehension study required |
| Receptionist/admin | Exact branch, FIFO and permissions | Dense scanning, keyboard, current feed provenance, action locks/version conflict recovery; do not reorder FIFO locally | Can staff locate and resolve a request faster with journal grouping? No baseline yet |
| Veterinarian | Exact patient/visit/source and clinical authority | Separate Owner data/clinical drafts/publication/amendments, irreversible-publication confirmation, source time | Do clinicians distinguish owner-reported/OCR/verified data? Actual clinical-presentation reviewer OWNER_NOT_ASSIGNED |

Scenario states follow current API contracts. Visual styling never grants RBAC. Findings must cite observed builds or source and state whether machine/heuristic/research/PO evidence. See UX-RESEARCH-PLAN and CLINICAL-INFORMATION-UX.
