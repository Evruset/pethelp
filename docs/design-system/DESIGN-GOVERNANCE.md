# Design governance —1.0.0
| Responsibility | Decision boundary | Assignment / approval |
|---|---|---|
| Product Owner | Current product scope, role outcomes, named acceptance/supersession | Current PO per project authority; no new implementation acceptance inferred |
| UX/UI authority | New interaction/visual hierarchy and source conflicts | OWNER_NOT_ASSIGNED |
| Frontend implementer | Platform adapters, contracts, tests, migration | Current change author; no user-research approval authority |
| Accessibility review | Keyboard/AT/contrast/zoom evidence and limits | OWNER_NOT_ASSIGNED; machine checks are evidence only |
| Business-domain review | Booking/status/price wording and operational consequences | PO within existing named authority; per-change approval not invented |
| Security/privacy | Entitlements, data minimization, tracking/capabilities | OWNER_NOT_ASSIGNED |
| Clinical presentation | Clinical terminology/source/publication consequences | OWNER_NOT_ASSIGNED |

Active source packages/design-system/tokens.json, semantic version1.0.0. Generated adapters are checked artifacts, not new authorities. Historical V50/V51 files remain immutable and compatibility mappings additive. Component APIs independently versioned with contract; compatible aliases retained. Token meaning/component prop removal/breakpoint or status-semantics change is breaking; additive optional variant is minor; contrast correction within same semantic meaning is patch, requiring visual/a11y evidence. Never edit generated adapters by hand.

Deprecate with replacement/affected surfaces/review condition; do not silently delete V50/V51 aliases. Rollback restores canonical revision plus regenerated adapters and representative UI together, preserving business contracts and historical evidence. No git reset/commit/deployment authorized here; these are future release procedures, not executed operations. Track adoption per surface and explicit deviations in MIGRATION-STATUS; FULL_PROJECT_ADOPTION stays PARTIAL until verified everywhere.

Exception record requires `{id, reason, screens/components, authority/owner, approvalState, introducedVersion, reviewCondition, regressionImpact}`. Example LEGACY-STYLE-01: pre-existing hardcoded styles; owner OWNER_NOT_ASSIGNED; approvedState=DOCUMENTED_TECHNICAL_DEBT_NOT_PRODUCT_APPROVAL; expires on surface migration or contrast/geometry defect; changed-file additions are gated against baseline, not hidden. No exception may weaken permissions/medical provenance/guest-first or BookingCore invariants.

Every change must declare guideline; reused component; introduced pattern; accessibility impact; responsive impact; source-bound evidence; exceptions; test results. Review copy/status without renaming backend enums. Quality gate failures cannot be outvoted. Source conflicts require explicit authority/resolution; unresolved product contradictions stop dependent work. User research and final PO visual acceptance remain separate pending gates.
