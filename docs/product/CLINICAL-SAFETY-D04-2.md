# CLINICAL-SAFETY-D04-2 — предложение политики

2026-10-21 · Revision 1 · **PROPOSED — NOT APPROVED** · READY_FOR_HUMAN_REVIEW после технической проверки пакета. Авторизация этого goal: только анализ и три документа; новые incident-операции не реализуются.

[Технический контракт](CLINICAL-SAFETY-D04-2-CONTRACT.md) · [решения S01–S08, тесты T01–T14 и согласования](CLINICAL-SAFETY-D04-2-ACCEPTANCE.md).

## Основание и границы

[REV2](PRODUCT-DECISIONS-01-REV2.md), [варианты D04.2](PRODUCT-DECISIONS-01-REV2-OPTIONS.md), [план](PRODUCT-DECISIONS-01-REV2-IMPLEMENTATION.md), [матрица](PRODUCT-DECISIONS-01-REV2-CONTRACT-MATRIX.md) остаются историческими документами. Более поздние [реализация](CLINICAL-WORKFLOW-IMPLEMENTATION-01.md), [приёмочный отчёт](CLINICAL-WORKFLOW-IMPLEMENTATION-01-ACCEPTANCE.md) и [API](CLINICAL-WORKFLOW-IMPLEMENTATION-01-API.md) подтверждают только изолированную реализацию D01.1–D03.4/D04.1. Согласие на D04.1 не распространяется на D04.2.

Задача: остановить последующее раскрытие ошибочно связанного документа, сохранить оригинал и определить полномочия для корректного нового документа. Авторизованный Owner пациента B может получать неверно отнесённые к B сведения пациента A: это ошибка клинической идентификации, даже при исправной аутентификации. Декларация «доступ только владельцу» её не устраняет.

`G01 = BLOCKED_EXTERNAL_AUTHORITY`; `D04.2 = NOT_APPROVED / NOT_VERIFIED`; `REAL_CLINICAL_PILOT = BLOCKED`; реальные медицинские данные и release **NOT_AUTHORIZED**. Не утверждаются соответствие ADR-0004, электронная подпись или нормативное supersession. Внешние Confluence 131074/2686977/786453 ранее недоступны; повторных запросов и внешних записей в этом goal нет.

## Таксономия и ожидаемые действия

Все действия containment/correction ниже — **PROPOSED — NOT IMPLEMENTED**. Существующая attestation — защита выбранного контекста, не доказательство клинической истины.

| ID | Сценарий / остаточный риск | Предлагаемая реакция |
|---|---|---|
| I01 | Неверный пациент выбран до start; врач может ошибочно подтвердить согласованный, но неверный контекст | Прекратить действие, сверить пациента независимо от открытой карточки; выбрать правильную запись и новую attestation. Если ничего не сохранено, не создавать фиктивный encounter/incident автоматически; обоснованный сигнал и решение фиксировать по approved procedure |
| I02 | Текст уже сохранён неверному пациенту во время осмотра | Немедленное provisional containment исходного visit и производных; остановить clinical edits/publication; сохранить исходный текст, автора и revisions; клиническое рассмотрение |
| I03 | Неверная связь обнаружена после completion, до publish | Та же restriction; completion не исправлять задним числом, publication запретить; Owner не показывать draft |
| I04 | Ошибочный результат опубликован | Синхронно закрыть новые выдачи по всем поддержанным путям; сохранить source/diary evidence; отдельные clinical correction и privacy review |
| I05 | Получатель уже видел/скачал | Всё из I04; сохранить известные факты авторизации/выдачи, отдельно достоверность факта просмотра; никаких обещаний удалить внешнюю копию |
| I06 | Информация предоставлена другой клинике | Existing share не обходит restriction; отзыв согласия блокирует только будущие обращения через этот grant. Независимая клиническая authority также подчиняется restriction. Ранее полученные копии требуют человеческого privacy response |
| I07 | Ошибка найдена после amendments | Ограничить весь original-result/amendment/revision/projection chain, включая отдельно расшаренный amendment; не исправлять раскрытие обычной новой amendment |
| I08 | Publish/amend/read конкурируют с containment | Единый DB barrier и порядок, описанные в контракте: после commit restriction новый допуск не выдаётся. Ранее допущенный ответ может оставаться in-flight; это учитывается как возможное раскрытие, а не успешный отзыв |

## Выбор минимальной модели containment

| Модель | Простота / размер | Покрытие / риск лишнего ограничения | Восстановление, audit, concurrency, sharing |
|---|---|---|---|
| A Document-level | Наименьшая таблица/операция | Легко пропустить amendment, draft revision, diary summary, visit-derived выводы; при текущем one-result-per-visit экономия мала | Нужен единый барьер на цепочку; самостоятельный result-флаг и отзыв одного share недостаточны |
| B Visit-level | Малый–средний размер, существующий stable visit | Закрывает результаты и amendments одного encounter; может скрыть и корректные клинические сведения этого visit, но не историю других визитов | Хорошая единица lock; одного boolean недостаточно для причины, нескольких incidents, clinical/privacy review и отдельного release |
| C Scoped incident + visit anchor | Средний–большой размер; тонкий incident-aggregate, без универсальной graph-платформы | Явный один visit и его доказанные производные; независимо идентифицированные копии/файлы добавляются только в том же разрешённом scope. Не блокировать весь pet/Owner/clinic | Incident, restriction generation, append-only решения и общий барьер. Несколько ограничений складываются; закрытие incident не открывает доступ; share checks независимы |

**Рекомендация S01: C с минимальным visit-level anchor из B.** Первый срез ограничен одним исходным visit/incident и полным result/amendment/diary/revision closure. Связанные файлы/копии требуют доказанной ссылки и явного resource scope; неизвестные внешние копии — disclosure facts, не автоматически управляемые ресурсы. Нельзя объявить file/ OCR-путь закрытым по одному флагу visit. Если необходимая поверхность не покрыта, её future disclosure должно быть технически отключено в утверждённом профиле либо real-data admission остаётся закрытым.

Restriction — независимая access-policy, а не новый статус DRAFT/PUBLISHED или второй жизненный цикл документа. Источник остаётся PUBLISHED в evidence; обычное чтение текста запрещено. Booking, capacity, законные несвязанные медицинские события и согласия других пациентов не меняются.

## Полномочия и разделение обязанностей

Все capability ниже новые и **PROPOSED — NOT IMPLEMENTED**; организационные роли ещё не означают существующих project accounts. Назначенные люди/дежурство/замещение не подтверждены — blocker.

| Участник | Разрешаемая функция | Запрет / контроль |
|---|---|---|
| Врач | Report в законно доступном ему контексте. При отдельно выданной emergency capability — немедленно restrict этот контекст по обоснованному подозрению | Не может произвольно читать другие records, менять petId, снимать restriction или утверждать собственную correction |
| Clinical Safety Owner / Lead | Независимо определить клиническую истину; принять correction decision; incident-scoped evidence access только по отдельному grant | Название роли не даёт общего медицинского доступа; review решения не превращает reviewer в автора |
| Privacy/Security Responder | Provisional restrict по точному resource/incident scope; собрать metadata disclosure facts; технически исполнить отдельно согласованный release | Не получает исходный медицинский текст, право клинического авторства или blanket cross-tenant access |
| Clinic Administrator | Передать сигнал и координировать задачи/контакты; видеть operational metadata | Admin membership само по себе не даёт restrict, medical read, correction или release |
| Platform Operator | Поддержать инфраструктуру/доступность approved gate; metadata monitoring | Нет blanket access/SQL-reparent/delete; действия с чувствительными evidence только в явно утверждённой роли и scope |

S02: быстрый provisional restrict не ждёт двух согласований; требуется достоверная личная identity, текущая DB capability/membership, точный resource scope, reason code и incident reference. Назначенным responders разрешается incident-scoped создание такого reference атомарно с restrict. Врач без emergency capability может только report; это не containment. Поэтому организационное назначение responder и доступность маршрута — prerequisites, а не обещание мгновенного реагирования на любой report.

Независимый clinical review следует за provisional action; автоматического TTL/снятия нет. Доказательства подозрения не требуют заранее назвать пациента A. Нельзя принудить врача угадывать petId A или добавить его Owner к wrong-context record. Злоупотребления provisional restrict расследуются; rate-limit не должен тихо отбрасывать уже принятый сигнал. Не вводится неподтверждённый срок реагирования.

S05: release требует отдельного клинического решения, privacy concurrence при возможном disclosure и исполнения другим уполномоченным actor. Инициатор не единолично снимает свою restriction; correction author не утверждает собственную clinical correction. Для безопасного release требуется свежая аутентификация/step-up, независимые approvals, их generation и тот же scope. Способ step-up и резервный человеческий процесс должны быть утверждены до реализации; бессрочный JWT не считается step-up.

## Клиническая коррекция

| Вариант | Оценка |
|---|---|
| A Restrict original + новый проверенный документ | Рекомендуемая клиническая операция: immutable original сохраняется; correction author работает только в новом законном verified context правильного пациента |
| B Versioned correction aggregate | Минимальная append-only связь incident → clinical decision → original → replacement нужна для доказуемости. Полноценный отдельный medical-document engine избыточен |
| C Amendment-only | Подходит только для разрешённого уточнения текста того же пациента. Не меняет неверного получателя, уже раскрытый оригинал и чужую запись; для wrong-patient недостаточно |

**S03: A + минимальная provenance-связь из B**, используя существующий clinical-result service для текста. Независимый reviewer подтверждает правильного пациента, источник фактов, автора, законность нового visit/context и допустимый объём повторного документирования. Автор не копирует текст автоматически: клинические факты должны быть проверены. Новый publication timestamp — фактический; при необходимости историческое время помощи явно отличают от времени нового документа, не backdate start/publish.

В первом техническом срезе replacement возможен только в уже легитимном проверенном контексте A с подходящими существующими правилами cardinality/lifecycle/authority. Если такого контекста нет или там уже есть несовместимый result, состояние `BLOCKED_CORRECTION_CONTEXT` отражается в review evidence; нельзя создать фиктивную консультацию/booking или обойти start window. Clinical Safety Owner должен утвердить процедуру для этого случая до real Pilot. Отдельный non-encounter correction-context был бы новым контрактом и требует отдельного решения; он здесь не утверждён и не маскируется под обычный visit. Ограничение исходного документа при этом сохраняется.

Никаких UPDATE petId/visitId, удаления published source, автоматического переноса текста, Owner linking или копирования medical consent B→A. Связь original/replacement видна только incident evidence reviewers с подходящими grant; обычный Owner A/B не получает идентификаторы, диагноз или историю другого пациента. Ошибка в тексте того же пациента, неверная patient association и раскрытие не тому получателю — три разных решения. Correction не отменяет privacy incident и не требует release original.

## Incident, restriction, correction и privacy — отдельные оси

**S04:** минимальные persisted incident states OPEN/CLOSED. REPORTED/CONTAINED/UNDER_REVIEW/CORRECTION_APPROVED/CORRECTED — события/проверяемые projections, не обязательные шесть DB-enums. Независимо хранятся active/released restrictions, append-only clinical decisions/correction links и privacy actions/disposition. Ни CLOSED, ни опубликованный replacement не снимают restrictions.

Закрытие: named accountable clinical owner, документированное решение о clinical correctness, корректирующий результат либо явная clinical disposition, privacy review с фактическими actions/обоснованием «не требуется», scope coverage и outstanding tasks. При неизвестном правильном пациенте, неподготовленном correction context, невыполненном обязательном уведомлении или unresolved handoff incident остаётся OPEN; передача ответственности фиксируется событием и не означает closure. Допускается только документированная clinical disposition «correction not indicated», не автоматическая подмена успеха. Новый сигнал по закрытому incident возвращает его OPEN и создаёт/усиливает active restriction атомарно. Release требует отдельной команды и новых разрешений; ошибочный original по умолчанию остаётся restricted постоянно, с retention по утверждённой политике.

## Privacy и безопасное отображение

S07: Privacy/Legal Owner определяет применимые юрисдикции и роли обработки, классификацию данных, затронутых лиц, severity, retention, необходимость/адресатов/содержание/сроки уведомлений, evidence-access и эскалацию. Здесь **не назначены юридические сроки или правовые основания**. Нужны сведения о реальных потоках и договорных обязанностях; PO не заменяет профильное заключение.

Различать authorization committed, bytes handed to transport, предполагаемую доставку, подтверждённый просмотр и скачивание. Неполный access-log не доказывает отсутствия disclosure. Ранее просмотренные, сохранённые, скриншотированные или переданные вне VetHelp данные нельзя отозвать технически; не обещать удаление downstream storage. Техническое ограничение, клиническая correction, privacy response и customer communication выполняются и фиксируются отдельно.

S06: в обычной Owner history скрыть medical text, snippets, amendments, filenames и производные affected-record summaries; оставить unrelated events. Если безопасно показать нейтральную placeholder-карточку в уже законно видимом B-контексте, предлагается «Документ временно недоступен. Уточните информацию в клинике.» Для прямого чужого идентификатора — обычное concealed404, не incident existence oracle. Текст illustrative, требует clinical/privacy approval. Он не означает удаление, завершённую correction или наличие документа пациента A. Admin получает operational metadata без medical text; врач — понятный запрет edits/publication и approved путь эскалации. Не показывать public incident ID/correct-patient link. Использовать canonical Design System; UI не создаётся этим goal.

Будущий клиент обязан заново авторизовать новый просмотр, удалять affected query/local-editor caches при известной restriction и не использовать stale-success/offline fallback. Уже показанный экран/байты — ранее раскрытые данные; тотальное мгновенное удалённое стирание не обещается. S06/S08 должны утвердить пределы обновления открытого экрана и offline-поведения до реализации; точный интервал не выдуман.

## Оценка и решение о продолжении

Размер **средний–большой**: небольшой incident/schema/API слой, но существенный объём — cross-path read gates, legacy compatibility, транзакционные read/write barriers и application cache policy. Это не универсальная MIS/incident-платформа. План будущей реализации: (1) scope/authority/schema и atomic restrict; (2) все readers/writers/projections/share/replay/cache gates совместно; (3) approved review/correction/release и human procedures; (4) T01–T14 + races/legacy rehearsal в новом синтетическом контуре. Включение отдельных небезопасных этапов не допускается.

Пакет пригоден для рассмотрения и выбора следующего bounded implementation goal, **сам по себе не является разрешением**. Все S01–S08 PROPOSED — NOT APPROVED; клинический/privacy owners должны быть назначены, ответственная authority и спорные параметры явно согласованы. S08 сохраняет real Pilot blocker до полной изолированной проверки, организационных инструкций/дежурства, human clinical UAT, privacy/security review и G01 reconciliation. Ни approval документов, ни machine review не разрешают реальные данные или release автоматически.
