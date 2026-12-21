# CLINICAL-SAFETY-D04-2 — acceptance и approval matrix

2026-10-21 · Revision 1 · **PROPOSED — NOT APPROVED**. Это проверка полноты проектного пакета, не приёмка реализации или готовности incident response. [Политика](CLINICAL-SAFETY-D04-2.md) · [source inventory и технический контракт](CLINICAL-SAFETY-D04-2-CONTRACT.md).

## Текущее и предлагаемое

Статусы IMPLEMENTED_AND_VERIFIED ниже используют **существующее изолированное evidence** [предыдущего goal](CLINICAL-WORKFLOW-IMPLEMENTATION-01-ACCEPTANCE.md); здесь runtime-тесты не выполнялись. Они не распространяются на clinical truth, production или новую D04.2 policy.

| Capability | Текущий статус / основание | Предлагаемое, пока не реализованное |
|---|---|---|
| D04.1 proof/context + assignment/current membership | IMPLEMENTED_AND_VERIFIED в изоляции; workflow/API/race evidence | Сохранить; независимо сверять physical patient. Matching IDs не устраняют ошибочное ручное подтверждение |
| Stable visit/result bindings, published source/amendment provenance | IMPLEMENTED_AND_VERIFIED в изоляции; migration compatibility/negative tests | Не менять identities; добавить incident/correction refs |
| Published-only Owner projection, share grant/revoke | IMPLEMENTED_AND_VERIFIED в пределах предыдущих сценариев | Добавить active restriction gate независимо от ownership/ACTIVE grants |
| `safety_restricted` target hook и publication DB guard | PARTIAL: отдельные target read/write guards проверены unit; нет общего Owner/share/legacy gate и approved restriction operation | Общая cross-path restriction + stable DB barrier и generation |
| Конкретный clinic shared-file route / OCR exceptions | IMPLEMENTED_NOT_VERIFIED в этом goal; source подтверждён, runtime enablement/incident lineage не проверялись | Явный closure/gate или документированное техническое отключение relevant path перед admission |
| Legacy Owner file/care-summary в PILOT_V1 | DISABLED по source global scope guard; не утверждается отключение clinic shared-download/OCR | Оставить профильное отключение; любое reopening — отдельная проверка поверхности |
| Common restriction, incident reporting/commands, scoped evidence readback | NOT_IMPLEMENTED | S01/S02/S04, совместный gate на read/write/share/cache/replay |
| Correction authorization/linkage, safe restricted Owner message | PRODUCT_DECISION_REQUIRED + CLINICAL_APPROVAL_REQUIRED; D04.2 NOT_APPROVED / NOT_VERIFIED | S03/S06; законный новый correct context без reparent/delete/backdate |
| Emergency/review/release organizational duties | CLINICAL_APPROVAL_REQUIRED; назначенные люди/coverage не подтверждены | S02/S04/S05; current scoped capability, separation of duties, step-up |
| Privacy assessment/notification/retention | PRODUCT_DECISION_REQUIRED для journey + профильное PRIVACY_LEGAL_APPROVAL PENDING | S07; реальные applicable jurisdiction/data-flow facts; не выдуманные сроки |
| G01 | EXTERNAL_AUTHORITY_BLOCKED | Реальная нормативная сверка; ADR-0004 не объявлен отменённым |

## Реестр решений S01–S08

Каждая строка имеет начальный статус **PROPOSED — NOT APPROVED**. «Требуемый approver» — роль, не назначенный человек. PO утверждает product/scope, не подменяет clinical/privacy authority.

| ID / current gap | Альтернативы → рекомендация | Clinical / privacy risk | Сложность / зависимости | Требуемые approvers | Статус |
|---|---|---|---|---|---|
| S01 Containment scope: только частичный target hook | Document / visit / incident-scoped → тонкий incident с одним visit anchor и полным derivative closure; явные linked copies | Узкий scope пропустит disclosure; широкий скроет законные unrelated records | Средняя–большая; полный source inventory, lineage, единый barrier на legacy/read/share | PO + Clinical Safety + Privacy + IT Security/Architecture | PROPOSED — NOT APPROVED |
| S02 Emergency authority: capability/дежурство отсутствуют | Только admin / ждать review / scoped provisional restrict → назначенный responder; врач только с отдельной emergency capability, иначе report-only | Задержка disclosure vs злоупотребление restriction; нельзя выдавать medical read | Средняя; назначенные обязанности, exact DB grants, доступность responder, reason/reference, audit | PO + Clinical Safety + Privacy + IT Security | PROPOSED — NOT APPROVED |
| S03 Correction: нет approved workflow | Reparent/delete / amendment-only / restrict + verified replacement → последний, minimal append-only link; ordinary result service | Ошибочная новая clinical truth, чужие identity links, повторное раскрытие | Средняя–большая; независимый review, correct-context authority/cardinality, no-context procedure, correction publication barrier | PO + Clinical Safety; Privacy для evidence/identity boundaries; Architecture | PROPOSED — NOT APPROVED |
| S04 Incident journey: отсутствует | Шесть lifecycle enums / один boolean / OPEN–CLOSED + events → последний, restriction/correction/privacy отдельно | Ложное «исправлено», потеря задач; CLOSED ошибочно открывает source | Средняя; accountable owner, disposition/closure evidence, reopen/escalate semantics | PO + Clinical Safety + Privacy; Security review | PROPOSED — NOT APPROVED |
| S05 Restoration: отсутствует | Auto TTL/close / single responder / independent explicit release → последний, per-restriction generation, two-person минимум и privacy concurrence при possible disclosure | Преждевременное восстановление; старые approvals после эскалации | Средняя; текущие grants, fresh step-up method, independent approvals, other active restrictions | Clinical Safety + Privacy + IT Security; PO для product boundary | PROPOSED — NOT APPROVED |
| S06 Owner view: published text остаётся readable | Молча удалить / раскрыть incident / neutral unavailable → нейтральная карточка только в законном контексте, no чужая identity; direct foreign ID404 | Текст/filename/связь могут повторно раскрыть A; misleading deletion/correction | Средняя; обе diary проекции, cache purge/new-open revalidation, approved mounted-screen/offline refresh guarantee и wording | PO + Clinical Safety + Privacy; Security/cache review | PROPOSED — NOT APPROVED |
| S07 Privacy response: policy/owners неподтверждены | Автоматические уведомления / игнорировать до correction / отдельный human assessment → последний, data-minimized notices и фактические actions | Новое раскрытие через notice, пропущенные обязанности/retention | Организационно значимая; applicable jurisdiction, roles/contracts, access facts/confidence, recipients, lawful retention | Privacy/Legal + Clinical Safety; PO для коммуникационного journey; Security evidence review | PROPOSED — NOT APPROVED |
| S08 Pilot gate: real data blocked | Gate только по коду / manual workaround / tested containment + procedures → последний; без joint readiness real admission закрыт | False readiness; неподконтрольные copies/cache/provider paths | Большая интеграционная проверка; T01–T14, source-profile coverage, назначенные owners/training, human UAT, G01 и отдельный release | PO + Clinical Safety + Privacy/Legal + IT Security/Architecture; отдельный уполномоченный release decision | PROPOSED — NOT APPROVED |

До последующей реализации нужно явно выбрать решения и разрешённый synthetic slice, а также утвердить ограничения: кто выдаёт/отзывает grants; независимость reviewer/author/executor; freshness/step-up; обработка отсутствующего correct visit; прекращение активного encounter при restriction; mounted-screen/offline guarantees; законный evidence access. Эти параметры нельзя молча додумать implementer. Полный human privacy notification процесс может оставаться неисполняемым в synthetic slice, но не быть объявлен approved/production-ready.

## Будущий acceptance contract T01–T14

**NOT EXECUTED IN THIS GOAL.** Только новый явно разрешённый synthetic contour, exact endpoint/DB/owner/marker validation, fixtures без реальных пациентов. Test counts и PASS заранее не назначаются. Для races — controlled barriers и обе последовательности, не предположение по таймингу.

| ID | Сценарий / обязательные assertions | Evidence будущего исполнения |
|---|---|---|
| T01 | Wrong patient before start: mismatched/stale proof/assignment/foreign scope deny, no visit/result; независимая human identity-check процедура. False attestation согласованного неверного контекста остаётся residual risk, не «доказанная clinical truth» | HTTP denies + SQL zero side effects; clinical walkthrough |
| T02 | Wrong patient during draft: scoped credible report-and-restrict commit; subsequent edit/create/publish/terminal-content/handoff обход denied; original/revisions unchanged; report-only не помечен contained | Before/after source hashes/IDs, generation, deny matrix, audit |
| T03 | Before publish: restricted completed/draft source cannot publish; author/revisions сохраняются; Owner не видит draft или incident identity | API/SQL/projection readback, no diary publication event |
| T04 | Published restriction: оба Owner diary representations (`entries.summary`, `clinicalEntries`), counts/pagination/direct result/current-result/amendment/legacy reads и known derivative paths не выдают text/snippets/foreign metadata; unrelated entries доступны. Content-bearing idempotent replay тоже deny | Cross-role/cross-route response matrix, SQL immutable original; conditional OCR/file path evidence или доказанное route disablement |
| T05 | Existing ACTIVE share RESULT и independently shared AMENDMENT/DOCUMENT не обходит restriction; revoke/current membership/independent grant проверяются отдельно; share list/catalog/new grant не раскрывают restricted metadata; unrelated refs остаются | Multiple clinic/owner fixture, grants preserved, deny/read audit; downstream copy fact отдельно |
| T06 | Concurrent publish/amend/restrict: если restriction первой commit — нет успешной новой publication/amendment/diary/outbox; если publication раньше — restriction затем запрещает новые выдачи. Correction-linked publication перепроверяет current approval под обоими root locks; escalation её инвалидирует | Barrier-controlled обе ordering, versions/events exactly-once, retained source |
| T07 | Warm server/BFF/query cache,304, old JWT/token, mounted UI, multi-tab, new-open/resume/offline: после commit новый server admission deny; no stale fallback, affected caches очищаются по signal/deny, offline new content не открывается. Проверить утверждённую границу mounted-screen refresh; in-flight/already-rendered bytes не считать recalled | Network/cache traces, UI state и actual timing относительно approved guarantee; limitations explicit |
| T08 | Wrong recipient уже скачал/увидел: будущий retrieval deny; source/logs/disclosure facts сохранены, confidence различает authorization/transport/view; notification record не подменён «отправлено». Система не заявляет удаление внешней копии | Simulated synthetic prior delivery + subsequent denies + human privacy procedure/record, без реальной отправки |
| T09 | Correct verified patient context, independent approver/current author/proof, immutable original, no consent/Owner copy, no backdated timestamps, unique correction decision→replacement. Link DRAFT before publish, publication+provenance atomic. Missing/occupied correct context fails safely без фиктивного encounter; original остаётся restricted | Correct/incorrect context + cardinality + escalation/old-author race + lost-response cases; clinician-reviewed procedure для no-context |
| T10 | Clinic admin/platform operator без incident evidence/clinical capability не читают текст через metadata/audit/revisions/evidence и не author correction/release. Scoped responder restrict не получает medical read; no A↔B link в Owner responses | Permission matrix/allowlisted DTOs, response/log content scans |
| T11 | Revoke/downgrade/expired scope или clinical-review grant с сохранённым JWT: incident command/read/replay и release denied; clinical/privacy approval после escalation устарела. Release executor не единственный approver/initiator; other active incident сохраняет deny | Real DB authority changes + old credentials; CAS/generation and audit; no unintended release |
| T12 | Committed response lost: same key/body возвращает original metadata после current authority; changed payload409; different responders/CAS; no duplicate incident transition/restriction/correction/event. GET current state и original-key retry; no-source-content response | API+SQL exactly-once/recovery, no false success; report-only vs restrict outcome distinguishable |
| T13 | Guest opaque receipt DTO содержит только booking data; не получает clinical/incident/correction identity по guessed IDs/Owner endpoints | Existing guest harness extended boundedly, concealment/content assertions |
| T14 | Populated legacy COMPLETED/PUBLISHED/amendment/diary fixture без incidents читает по прежней authority; старые IDs/authors/times/content preserved; no fictional actual start/signature/incident. Restricted legacy rows всё же deny при feature off/old route; safe rollback не обходит gate | Forward migration empty+populated+repeat/checksum/constraints; flags/profile matrix; no destructive DOWN |

Дополнительно в рамках этих cases: restricted-original evidence read только с purpose-limited grant; no medical text в audit/outbox/общем metadata; union двух incidents; close не снимает restriction; release vs escalate/новый incident; denied gate availability не возвращает cached content; optional provider dispatch suppression если такой channel реально включён. Отсутствующий канал обозначить DISABLED/NOT_VERIFIED с источником, а не фиктивным тестом интеграции.

## Ownership и external blockers

| Область | Кто должен утвердить / что отсутствует |
|---|---|
| Product journey/scope S01–S08 | Product Owner; текущее разрешение только на этот анализ, approval implementation PENDING |
| Clinical truth, correction/no-context/active-encounter procedure, restoration | Назначенный Clinical Safety Owner; назначение/полномочия/замещение не подтверждены, approval PENDING |
| Evidence access, jurisdictions, retention, notification decisions/notices | Назначенный Privacy/Legal Owner; контекст и owners неподтверждены, approval PENDING; no invented legal deadlines |
| Emergency capabilities, transaction/gate coverage, cache/infra/provider limits | IT Security / Architecture; требуется review будущего design/implementation и реального deployment profile |
| External norms G01 | Confluence131074/2686977/786453 ранее suspended-inactivity; actual reconciliation BLOCKED_EXTERNAL_AUTHORITY, новых reads/writes нет |
| Real Pilot | Tested all-path containment, correction and organizational procedures, human clinical/visual UAT, applicable privacy/security approval, G01 и explicit real-data/release permission — все обязательны; сейчас BLOCKED / NOT_AUTHORIZED |

## Lightweight validation и итог

Один focused source reconciliation; C3/R3 contract-only, complex context ceiling. Explicit user budget ограничивает независимую проверку одним safety/security reviewer вместо multi-validator quorum. Root — единственный writer. Только три новых документа и один append к current-state; production source/schema/runtime/данные/исторические decision/evidence не изменяются. Без Docker, браузера, API запросов, E2E, migration execution, booking, notification, staging/commit/push/remote writes.

Проверки документа: наличие I01–I08/S01–S08/T01–T14, local source links, различение current/proposed и roles, отсутствие fabricated approval/deadline; protected tracked-diff fingerprint и initial/final status; git diff --check. Local references36/36 PASS; I01–I08/S01–S08/T01–T14 PASS; protected tracked-diff неизменен, index пуст, git diff --check exit0. Один read-only reviewer d04_2_review: PASS, blocking defects нет. Его nonblocking clarification о закрытии unresolved handoff устранён одним documentation correction cycle: unresolved остаётся OPEN. Никаких runtime/E2E проверок. Документный PASS не является доказательством работающего containment.

| Exit criterion | Статус |
|---|---|
| CURRENT_DISCLOSURE_SURFACES | PASS — source-bounded inventory; runtime/CDN/lineage unknowns явно ограничены |
| INCIDENT_TAXONOMY | PASS — I01–I08 |
| CONTAINMENT_MODEL_COMPARISON | PASS — A/B/C |
| RECOMMENDED_CONTAINMENT_POLICY | PROPOSED |
| CORRECTION_POLICY | PROPOSED |
| CLINICAL_AUTHORITY_MODEL | PROPOSED |
| PRIVACY_BOUNDARIES | PASS — границы/вопросы, не legal approval |
| OWNER_SAFE_PROJECTION | PROPOSED |
| API_SCHEMA_CONTRACT | PASS — проектный контракт, routes/entities NOT IMPLEMENTED |
| CONCURRENCY_RISK_ANALYSIS | PASS — проектные ordering/limits, не runtime proof |
| HISTORICAL_COMPATIBILITY_PLAN | PASS |
| T01_T14_ACCEPTANCE_PLAN | PASS — NOT EXECUTED |
| S01_S08_DECISION_PACK | PASS — каждый PROPOSED — NOT APPROVED |
| TARGETED_INDEPENDENT_REVIEW | PASS — bounded proposal-level review, не clinical/privacy approval |
| PRODUCT_OWNER_APPROVAL | PENDING |
| CLINICAL_SAFETY_APPROVAL | PENDING |
| PRIVACY_LEGAL_APPROVAL | PENDING |
| D04_2_IMPLEMENTATION | NOT_STARTED |
| G01_NORMATIVE_RECONCILIATION | BLOCKED_EXTERNAL_AUTHORITY |
| REAL_MEDICAL_DATA | NOT_AUTHORIZED |
| PILOT_RELEASE | NOT_AUTHORIZED |

**Достаточность для следующего шага:** пакет даёт техническую основу для отдельно сформулированного synthetic implementation goal после явного решения по S01–S08/назначения необходимых authority и согласования спорных параметров. Сам пакет и machine review не авторизуют реализацию; до соответствующего решения нельзя выполнять incident commands даже на сохранённых acceptance DB. Real Pilot блокируется независимо от разрешения на будущую синтетику.

Efficiency **ACCEPTABLE**: одна bounded source reconciliation, один design pass, один независимый reviewer (inherited model, точный model ID не запрашивался), одна документационная clarification, ноль test/build/Docker/browser/API calls и ноль внешних calls. Без RAG/repo-wide audit/переоткрытия исторического evidence. Полный точный счёт просмотренных строк/токенов не используется как доказательство безопасности.
