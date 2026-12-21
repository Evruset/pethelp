# Vetora — more clinic cards and real-photo preparation

**PARTIAL — directory slice PASS; real-photo slice BLOCKED.**2026-11-02. Six additional real Moscow branches are on the homepage, alongside the existing live API booking card. Real photos are prepared but **not enabled**. Your earlier Gate3 requires verified source,rights and clinic/location association; sources/association are checked,permission is not established. The required user question is pending; no answer/approval inferred.

[Private candidate-photo gallery](evidence/VETORA-CLINIC-PHOTOS/photo-candidates.html) · [independent directory review](evidence/VETORA-CLINIC-PHOTOS/independent-review.md) · [capture receipt](evidence/VETORA-CLINIC-PHOTOS/capture.json).

## Stage Gate Matrix

| Slice | Checks | Verdict | Evidence | Independent assessment | Transition |
|---|---|---|---|---|---|
|1 More clinic cards|6verifiedbranches,source links,no invented booking API IDs,search/reset,API503behavior,tests/types/sixwidths|PASS|tests.log:7/7,2suites exit0;types.log exit0;verification.json PASS;capture.json6widths0Axe/overflow/runtime/brokenimages|1440/1920/390tails+source PASS|Directory slice accepted|
|2 Real branch photos|Actualsource,exactbranchassociation,reusepermission,crop/loading/fallback|BLOCKED|6privatecandidates+hashes;approvedClinicPhotos empty;permission evidence absent|Not accepted; no photo review substituted for rights input|Stop dependentphotoactivation/acceptance|

## Verified directory sources

- [Белый Клык — Митино](https://www.bkvet.ru/contacts/mitino/) — Москва, Митинская улица, 55, корпус 1.
- [Белый Клык — Пресня](https://www.bkvet.ru/contacts/presnya/) — Москва, Красная Пресня, 6/2.
- [Белый Клык — Крылатское](https://www.bkvet.ru/contacts/krylatskoe/) — Москва, Крылатская улица, 5.
- [Свой Доктор — Кузьминки](https://www.svoydoctor.ru/vladeltsam/filialy/filial-kuzminki/) — Москва, Жигулёвская улица, 6, корпус 2.
- [Свой Доктор — Бирюлёво](https://www.svoydoctor.ru/vladeltsam/filialy/filial-biryulevo/) — Москва, Медынская улица, 5А, корпус 1.
- [Свой Доктор — Чертаново](https://www.svoydoctor.ru/vladeltsam/filialy/filial-chertanovo/) — Москва, Россошанская улица, 4, корпус 1.

Checked2026-11-02 on exact official branch pages. Strogino is closed for reconstruction and excluded. Prototype photos labelled unbound to a branch were not copied. Public source availability is not recorded as a reuse licence. Six selected image bytes remain under `dev/vetora-clinic-photos/candidates/`, outside product assets; local review gallery links the exact branch and original photograph. Presnya candidate selected from branch-building gallery rather than department/patient gallery. No photos assigned to the synthetic API clinic.

## Implementation and checks

Changed `src/guest/clinic-directory.ts`(sixrecords,discriminatedbookable/directorymodel,approvedphotoregistry), `HomeClinicCards.tsx`(honestactions/caption/photo-errorfallback), `DiscoveryHome.tsx`(mergeddirectoryfilter/count/errorstates), `clinic-directory.test.ts`. Prototypedata/remotephotos/scripts not activated. New external links are visible as official site actions; no fake partnership,slots,prices or ratings. On API failure, static sourced directory remains usable and stale booking cards are hidden. Source/Website duplicate link is a nonblocking P2.

Focused tests7/7 PASS,2suites,exit0;typecheckPASS,exit0. Actual sixwidths390/430/768/1024/1440/1920:top+tail12frames,0Axeviolations,0overflow/broken/runtime. Actual browser verification PASS:6directorycards/no booking commands, official domains, Medynskaya search/reset, no unapprovedimages inDOM,controlled503 keepsdirectory6/hidesstaleAPIentries.0writes. Independent reviewer read-only,Root sole writer; no backend/Core/auth/OTP/DB/datareset/deps/commit/push/deploy/externalmessages.

Next bounded step:obtain user-provided permission evidence or approved originals; activate only authorised exact photos with source credit, verifyactualcrop/scaling/loading/onerror acrossaffectedwidths, independentphotoacceptance. Until then no COMPLETE claim. Brand Vetora is now explicitly confirmed by user. Earlier accepted homepage evidence is retained for unchangedcontracts; changed clinic-card contract has fresh receipts.
