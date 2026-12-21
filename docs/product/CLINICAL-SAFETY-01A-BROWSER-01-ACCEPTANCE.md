# BROWSER-01 acceptance

**PARTIAL/BLOCKED**,2026-10-25. Final browser process exit1:7completed orchestration steps/3failed; no aggregate acceptance. Do not sum attempts or API probes as tests.

| Exit criterion | Result | Actual evidence / limitation |
|---|---|---|
| TARGET_FIXTURE_VALID |PASS|Verified real assignment/publication/Owner/scoped responder;25canonical HTTP commands|
| B01_OWNER_BEFORE |PASS|Exact completed hold, published result+amendment visible in actual Owner|
| B02_REPORT_ONLY |PASS|Tab+Enter,200REPORT_RECORDED, distinct message, content200|
| B03_RESTRICTION_COMMAND |PASS|Actual UI200RESTRICTION_APPLIED;SQL OPEN/generation1/audit1/outbox1/source hashes unchanged|
| B04_OWNER_AFTER |PARTIAL|First foreground filtered; unrelated detail visible. Full away/back/detail/reconnect not reached|
| B05_VET_RESTRICTED |PASS (fresh route); active-state proof incomplete|Assigned canonical route truthful restricted UI, no affected text/actions. C05 stopped before denial|
| B06_CLINIC_OPERATIONAL |PASS|Scoped metadata; admin medical/restriction403; responder medical403; no release/correction|
| B07_CACHE_REVALIDATION |PARTIAL|Warm/late setup failed selector; Owner navigation/reconnect incomplete; shared projection unverified|
| B08_RESPONSIVE_ACCESSIBILITY |PARTIAL overall; measured viewsPASS|12measurements:390/768/1440/2048,overflow0/Axe seriouscritical0/visiblefocus; primary keyboard actionsPASS. Complete after-navigation screen absent|
| ZOOM_200 |NOT_VERIFIED|Native preference/API attempt exit1; observed100%metrics. No emulation accepted|
| ACTUAL_BACKEND_API |PASS|Real3355 API and Clinic BFF; no clinical mocks|
| ACTUAL_POSTGRESQL_STATE |PASS|Stage-owned child, persisted restriction and event counts|
| NO_SENSITIVE_CONTENT_AFTER_NEW_ADMISSION |PARTIAL|Fresh Owner filteredAPI and Vet routePASS; active cached share/late response not established|
| UNRELATED_RECORDS_PRESERVED |PASS|Owner unrelated detail/Vet result+editor; SQL unrestricted and HTTP200|
| ROLE_SEPARATION |PASS|Current scoped receptionist vsordinaryadmin; medicalauthority not inferred from incidentgrant|
| BROWSER_HARNESS_EXIT |FAIL|Finalexit1;7stepsPASS3FAIL|
| INDEPENDENT_REVIEW |PARTIAL / CHANGES REQUIRED|One read-only reviewer; no release inference|

CLINICAL_UX_STATE_01=REUSED_PASS; CLINICAL_SAFETY_INTEGRATION_01=REUSED_PASS. None rerun.

## Commands and exits

Node22.22.2 on PATH, repository root:

```
node dev/clinical-safety-01a-browser-01/prepare.mjs
node dev/clinical-safety-01a-browser-01/run.mjs init
node dev/clinical-safety-01a-browser-01/run.mjs api
node dev/clinical-safety-01a-browser-01/run.mjs fixture
node dev/clinical-safety-01a-browser-01/frontend.mjs portal
node dev/clinical-safety-01a-browser-01/frontend.mjs owner
node dev/clinical-safety-01a-browser-01/browser.mjs initial
node dev/clinical-safety-01a-browser-01/browser.mjs repair1
node dev/clinical-safety-01a-browser-01/browser.mjs repair2
node dev/clinical-safety-01a-browser-01/zoom.mjs
node dev/clinical-safety-01a-browser-01/post-proof.mjs
```

prepare/init/finalfixture0; API/frontends diagnostic ongoing; initial1(before-state navigation),repair1 1(startup API misuse),repair2 1(7PASS3FAIL),zoom1(NOT_VERIFIED),supporting post-proof0. Two fixture import/package setup attempts exit1 before DB seeding; retained logs. No fixture reseed or source reset. `cd apps/clinic-portal && npm run typecheck` exit0; root `git diff --check` exit0.

Browser request interception exists solely for holding/fulfilling a genuine route.fetch response; the failed warm setup never reached it. No fake denial/content/authorization used. C06 therefore NOT_VERIFIED, not a late-response PASS. Browser failure stack shows strict-mode duplicate target markers in consultation/shared medical data. Owner B04 failure is banner timeout; after-image is unrelated detail, not an affected-content disclosure.

## Evidence

- [Final browser](evidence/CLINICAL-SAFETY-01A-BROWSER-01/browser-repair2.json), [execution log](evidence/CLINICAL-SAFETY-01A-BROWSER-01/browser-final.log)
- [Owner before](evidence/CLINICAL-SAFETY-01A-BROWSER-01/screens/repair2-owner-before.png)
- [Report-only](evidence/CLINICAL-SAFETY-01A-BROWSER-01/screens/repair2-clinic-report-only.png)
- [Clinic restricted](evidence/CLINICAL-SAFETY-01A-BROWSER-01/screens/repair2-clinic-after.png)
- [Vet restricted fresh route](evidence/CLINICAL-SAFETY-01A-BROWSER-01/screens/repair2-vet-after.png)
- [Owner unrelated detail after restriction](evidence/CLINICAL-SAFETY-01A-BROWSER-01/screens/repair2-owner-restricted-390.png) — filename is not a restricted-diary success claim
- [SQL/current HTTP proof](evidence/CLINICAL-SAFETY-01A-BROWSER-01/post-proof.json)
- [Cache/file inventory](evidence/CLINICAL-SAFETY-01A-BROWSER-01/coverage.json)
- [Native zoom attempt](evidence/CLINICAL-SAFETY-01A-BROWSER-01/zoom.json)
- [Independent review](evidence/CLINICAL-SAFETY-01A-BROWSER-01/review.md)

Runtime identity/fixture command evidence and screenshots manifest are retained in the same directory. SQL before/after and browser network status/cache headers are in final browser JSON. Raw general evidence has no JWTs or real clinical data.

No third repair. Full01A remainsPARTIAL; linked DOCUMENT/OCR disclosure paths not verified. Clinical/privacy approvals pending; G01 external blocked; correction/release not implemented; real-data/production release not authorized; Pilot blocked. Already rendered/downloaded/clipboard content cannot be recalled; no purge deadline claimed.
