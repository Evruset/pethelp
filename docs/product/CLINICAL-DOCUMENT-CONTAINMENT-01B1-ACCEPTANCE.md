# CLINICAL-DOCUMENT-CONTAINMENT-01B1 — ACCEPTANCE PASS

Bounded synthetic scope only.

| Scenario | Result | Proof |
|---|---|---|
| SC01 | PASS | Genuine pre-restriction HTTP positive; actual restriction command |
| SC02–SC04 | PASS | Owner/Clinic refs and labels filtered; historical grant ACTIVE |
| SC05 | PASS | New restricted create404; no new effect |
| SC06 | PASS | Safe revoke200; current resources filtered |
| SC07 | PASS | Create replay201 original identity/current filtering; changed payload409 |
| SC08 | PASS | Revoke replay200; single event/outbox |
| SC09 | PASS | Diary document metadata absent |
| SC10 | PASS | 210 uploads/202 restricted/8 visible; independent total13 and exact offsets |
| SC11 | PASS | Owner/Clinic/diary both lock orders; real snapshot40001 retry |
| SC12 | PASS | Revoke both orders; no deadlock/reactivation |
| SC13 | PASS | Restrict-first create404/replay safe; concurrent same-key one effect |
| SC14 | PASS | Current role/inactive/foreign Owner/document denied; isolated consent revoke proven |
| SC15 | PASS | Unrelated DOCUMENT/RESULT/AMENDMENT/diary retained |
| SC16 | PASS | Source/clinical/byte hashes, authorship/history preserved at baseline |
| SC17 | PASS | Persisted denial with command flagoff; OpenAPI parity |
| SC18 | PASS | PASS — reused DOC01A direct metadata/download evidence; admission unchanged |

All required bounded exit flags PASS: OWNER_DOCUMENT_CATALOGUE, CLINIC_DOCUMENT_CATALOGUE, SHARING_CURRENT_VIEW, RESTRICTED_SHARE_CREATE, SAFE_REVOKE, SAFE_CREATE_REPLAY, SAFE_REVOKE_REPLAY, OWNER_DIARY_DOCUMENT, DOCUMENT_FILTER_BEFORE_LIMIT, SHARING_DOCUMENT_RACE_SAFETY, CURRENT_AUTHORITY, UNRELATED_DATA_PRESERVED, DOCUMENT_PROVENANCE_PRESERVED, FEATURE_OFF_DENIAL, FOCUSED_TESTS, INDEPENDENT_REVIEW.

Evidence: cases.json (HTTP/SQL/races/preservation), supplement.json (independent pagination and isolated consent), file-provenance.json, openapi.json/openapi-503.json, terminal-*.json, tests-initial.log, unit-initial.log/unit-repair1.log, build logs, checks.json, independent-review.md and git-before/git-after.json under [evidence](evidence/CLINICAL-DOCUMENT-CONTAINMENT-01B1/). Natural main integration exit0/17PASS; units40PASS/1FAIL then failed-case-only1PASS/0; supplement0; final build0. Initial failed logs retained; two repair cycles, no forceExit.12 race receipts are nested scenarios, not12 additional Jest tests. SC18 is reused evidence, not a new run.

Scope, lock order, exact response changes, file inventory, limitations and external gates are in [delivery report](CLINICAL-DOCUMENT-CONTAINMENT-01B1.md). Reviewer PASS does not approve release. Full containment/LEVEL2 remain PARTIAL; OCR/client/inheritance/release deferred, Clinical and Privacy/Legal pending, real data/Pilot/production unauthorized or blocked.
