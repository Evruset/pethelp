# Контракты взаимодействия

[Реестр](api.md) связывает каждый путь NestJS с ролью, обработчиком и сценарием. [HTTP в JSONL](http.jsonl) содержит аргументы декораторов NestJS и опубликованные Swagger параметры, описания запросов и ответов. [Схемы DTO](dto.jsonl) разрешают ссылки по имени и профилю. Отсутствие тела или ошибки в Swagger может означать неполную аннотацию. Например, API-039 принимает объект с summary, а API-020 требует заголовки из сигнатуры метода. Дальше описаны правила обработки и реальные различия между путями.

## Границы вызовов

| Инициатор → получатель | Контракт передачи | Где контролируется |
| --- | --- | --- |
| Owner Native → Nest | JSON, Authorization Bearer с непрозрачным vh_ credential. На устройстве используется SecureStore. У запроса создания и повтора один Idempotency-Key | [Хранилище](../../apps/owner-app/src/session/secure-session-store.ts) · [создание](../../apps/owner-app/src/booking/booking-api.ts) |
| Браузер владельца → Expo → Nest | /api/owner/v1/… → /v1/… по разрешённому перечню. Cookie __Host-vethelp_owner_session с HttpOnly, Secure, SameSite=Lax. Для изменений проверяются Origin и Host. Для запроса и повтора OTP подписывается контекст IP. Проксируются If-Match, Idempotency-Key и X-Correlation-ID. Таймаут обращения 10 секунд | [Bridge](../../apps/owner-app/src/server/owner-web-bridge.ts) |
| Браузер клиники → Next.js → Nest | Сервер извлекает vethelp_clinic_session, проверяет сессию и передаёт Bearer в VETHELP_API_BASE_URL. Например, /api/clinic/booking-holds/{holdId}/confirm → /v1/clinic/booking-holds/{holdId}/confirm. Для клинических команд BFF обрабатывает сбой upstream как 503 | [Сессия](../../apps/clinic-portal/lib/auth/clinic-session.ts) · [подтверждение](../../apps/clinic-portal/app/api/clinic/booking-holds/[holdId]/confirm/route.ts) · [результат](../../apps/clinic-portal/lib/api/clinical-result-bff.ts) |
| Операционный портал → Nest | Страница /ops/security читает /v1/ops/slo-snapshot и /v1/ops/audit-events через серверную библиотеку. Нужна платформенная роль | [Ops API](../../apps/clinic-portal/lib/api/ops-slo.ts) |
| Работник → Nest или сервис | POST /internal/workers/expire-holds требует WorkerAuthGuard. Внутренний таймер вызывает сервис без HTTP | [Guard](../../backend/src/auth/worker-auth.guard.ts) · [таймер](../../backend/src/workers/hold-expiration.service.ts) |

В [main.ts](../../backend/src/main.ts) для CORS заданы GET, POST, OPTIONS. PATCH и заголовок If-Match в соответствующих списках отсутствуют. Для браузерной интеграции это важно при прямом cross-origin запросе. Клиенты с серверным посредником имеют собственные правила маршрутизации. Глобальный ValidationPipe включает transform, whitelist и forbidNonWhitelisted. У методов с inline-типами фактические ограничения определяются явными проверками полей.

## Сессия и идентичность

1. `POST /v1/auth/otp/request` принимает `phone` в E.164. `POST /v1/auth/otp/resend` получает `challengeId`. Успешный ответ содержит challengeId, expiresAt, resendAvailableAt. Сервис хранит хеш, версию ключа и попытки. Порт получает идентификаторы попытки и challenge, адресат, код, срок и корреляцию. Результат доставки фиксируется для конкретной попытки. Действующая заглушка и блокер описаны в G-01.
2. `POST /v1/auth/otp/verify` принимает challengeId, code и опционально deviceName. При успехе Nest возвращает sessionToken, expiresAt и owner.id, сервер хранит хеш. Срок вновь созданной сессии в коде 30 дней. Веб-посредник устанавливает cookie и отдаёт браузеру expiresAt и owner.id.
3. `GET /v1/auth/session` на backend возвращает subjectId, roles, effectiveCapabilities и clinicScopes. Веб-версия владельца получает authenticated, subjectId, roles и expiresAt. `POST /v1/auth/logout` завершает сессию с ответом 204. [Код авторизации](../../backend/src/auth/owner-auth.service.ts) · [порт](../../backend/src/auth/otp-delivery.port.ts)
4. При Bearer с префиксом vh_ сервер проверяет запись сессии, иначе валидирует JWT HS256, issuer, audience и структуру claims. Роли для capability приходят из контекста субъекта. Для ресурсов филиала evaluator проверяет разрешённую область токена и активное, не отозванное членство. Список clinicScopes строится по членствам в активных филиалах. Эти вычисления могут дать разные результаты при смене роли или области, см. G-23. [Guard](../../backend/src/auth/jwt-auth.guard.ts) · [сессия](../../backend/src/auth/effective-session.controller.ts)

## Сценарий от свободного слота до дневника

```mermaid
sequenceDiagram
  actor O as Владелец
  participant A as NestJS
  participant D as PostgreSQL
  actor R as Регистратура
  actor V as Врач
  O->>A: GET availability
  A-->>O: slotId, expectedVersion, timezone
  O->>A: POST booking-holds, ключ команды
  A->>D: Проверка, резерв, аудит, outbox
  A-->>O: 201 PENDING_CONFIRMATION, holdId, expiresAt
  R->>A: GET booking-queue
  alt Клиника подтверждает до срока
    R->>A: POST confirm, If-Match, ключ команды
    A->>D: Уменьшить held_count, увеличить booked_count, создать appointment
    A-->>R: 200 CONFIRMED, appointmentId
    O->>A: GET owner/bookings/{holdId}
    V->>A: POST complete с summary
    A->>D: Завершить hold и appointment, создать visit
    A-->>V: 200 COMPLETED, visitId
    V->>A: POST results, затем POST publish
    A->>D: Опубликовать и создать diary_entry
    O->>A: GET pets/{petId}/diary
    A-->>O: clinicalEntries с результатом и дополнениями
  else Отказ, отзыв или истечение
    A->>D: Освободить резерв, записать исход и событие
    O->>A: GET booking-holds/{holdId}
    A-->>O: REJECTED, CANCELLED или EXPIRED
  end
```

### Каталог и заявка

- `GET /v1/owner/clinic-catalog?q=…` и `GET /v1/owner/clinic-catalog/{clinicId}/locations/{locationId}` дают выбор филиала и услуги. Для карточек врачей используется `GET /v1/clinics/{clinicId}/doctors?locationId=…`. В публичном API есть дополнительные фильтры расстояния, специального режима обслуживания и времени. Применимость к Pilot сверяется отдельно. [Каталог](../../backend/src/public-catalog/public-catalog.service.ts)
- Для выбранной услуги API-084 выдаёт observedAt, horizonEndsAt, timezone, clinicName, serviceName и slots. У слота есть slotId, startsAt, endsAt, localDate, localTime, expectedVersion. Клиент передаёт expectedVersion как **expectedSlotVersion**. Пустой массив — допустимый ответ 200, отсутствующий контекст даёт 404.
- `POST /v1/owner/pets` требует Idempotency-Key и объект с name длиной 1–120 и species из DOG, CAT, OTHER. Ответ содержит созданного питомца. Список и чтение в Pilot отбирают собственных неархивированных питомцев. [Контроллер](../../backend/src/auth/owner-pet-mvp.controller.ts)
- `POST /v1/booking-holds` требует UUID в Idempotency-Key, Bearer владельца и шесть полей. В теле отсутствуют цена, владелец и doctorId. Иллюстрация запроса с синтетическими UUID ниже.

```json
{
  "clinicId": "10000000-0000-4000-8000-000000000001",
  "locationId": "20000000-0000-4000-8000-000000000002",
  "serviceId": "30000000-0000-4000-8000-000000000003",
  "slotId": "40000000-0000-4000-8000-000000000004",
  "petId": "50000000-0000-4000-8000-000000000005",
  "expectedSlotVersion": 2
}
```

Сервис проверяет питомца владельца, активность и согласованность клиники, филиала и услуги, поддерживаемый вид, будущее начало, состояние OPEN, версию, отсутствие дублирующей активной заявки и остаток вместимости. Код 201 в Pilot содержит holdId, slotId, status=PENDING_CONFIRMATION, confirmationMode=MANUAL, expiresAt, lastUpdatedAt, serverNow, aggregateVersion, nextAction=READ_STATUS и correlationId. Пример контракта проверен по [тесту HTTP](../../backend/test/owner-clinic-catalog-http.e2e-spec.ts).

### Очередь, статусы и отмена

| Команда или чтение | Вход | Наблюдаемый исход |
| --- | --- | --- |
| API-047 GET booking-queue | clinicId, locationId, limit по умолчанию 50, максимум 100 | Ожидающие заявки по state_changed_at, затем id. Для решения брать holdId и текущую version |
| API-030 POST confirm | holdId, Idempotency-Key, If-Match | 200 CONFIRMED и appointmentId. Проверяются срок, версия и более ранняя доступная заявка. Удержание превращается в занятое место |
| API-031 POST decline | Те же заголовки, опционально declineReason до 500 символов при обработке | 200 REJECTED, освобождение места, событие с reason=CLINIC_DECLINED и аудит booking.declined |
| API-032 POST request-notes | Те же заголовки, noteRequest, обрезка до 1000 символов | 200, новая version, requestedNote, state=MANUAL_CONFIRM_PENDING. Счётчик и срок сами по себе не меняются |
| API-027 GET hold | holdId и разрешённый субъект | Публичный статус, aggregateVersion, время сервера и контекст выбора. В Pilot поле state скрыто |
| API-011 и API-013 GET owner/bookings | bucket, petId, cursor, limit 1–50 для списка, holdId для детали | Группы, nextCursor, presentation. Деталь содержит actions и cancellation. Для отмены брать cancellation.aggregateVersion |
| API-036 POST owner/bookings/{holdId}/cancel | Idempotency-Key, If-Match, необязательный reasonCode из OWNER_PLANS_CHANGED, PET_RECOVERED, OTHER | 200 CANCELLED в Pilot. Для ожидающей заявки снимается held_count. Для подтверждённой уменьшается booked_count и запись получает CANCELLED |
| API-040 и API-041 GET appointments | Точная пара клиника–филиал, bucket, cursor, limit 50 по умолчанию, максимум 100. В деталях appointmentId | Предстоящие и исторические строки. Курсор фиксирует снимок и порядок. Граница конца слота учитывается отдельно от статуса |
| API-066 и API-067 | holdId, для events доступны afterVersion и afterSequence | Разные источники истории и событий. Проверяются полномочия на конкретный hold |

[Команды](../../backend/src/booking-core/booking.controller.secure.ts) · [Сервис решений](../../backend/src/booking-core/booking-security.service.ts) · [Проекция владельца](../../backend/src/auth/owner-appointments.service.ts) · [Реестр клиники](../../backend/src/booking-core/clinic-appointments-registry.service.ts)

| Внутренний hold | Pilot GET hold | Доменное следствие |
| --- | --- | --- |
| MANUAL_CONFIRM_PENDING | PENDING_CONFIRMATION | Есть резерв и срок решения. В Pilot наружу передаётся SLA в 15 минут. Внутреннее expires_at установлено на 16 минут. См. G-09 |
| CONFIRMED | CONFIRMED | Создан appointment. Возможны отмена владельцем и завершение врачом |
| RELEASED | REJECTED при booking.declined, иначе CANCELLED | Резерв освобождён. Причина в списке записей может отличаться, см. G-06 |
| EXPIRED | EXPIRED | В Pilot обработчик использует confirmation_sla_expires_at. Отдельный ClinicSlaMonitorWorker в Pilot пропускает обработку |
| COMPLETED | CONFIRMED | Завершение видно в реестре, карточке врача и данных визита. Статус публикации хранится отдельно |
| ALTERNATIVE_PENDING и SLA_BREACHED | PENDING_CONFIRMATION и EXPIRED соответственно | Правила отображения совместимых данных. Их наличие в enum не гарантирует достижимость перехода в Pilot |

Фактический граф переходов шире этих проекций. Для отмены подтверждённого Pilot hold сервис проверяет допустимость цепочки через CANCELLATION_REQUESTED и записывает конечное RELEASED за одну транзакцию. В расширенном варианте возможен отдельный длительный CANCELLATION_REQUESTED. В `isMvpTerminalState` CONFIRMED завершает этап ожидания решения. Последующий переход к COMPLETED определён в том же модуле. [Граф](../../backend/src/booking-core/booking-state-machine.ts) · [маппинг](../../backend/src/booking-core/booking.types.ts)

### Расписание и пациент

Для API-049–063 общий префикс `/v1/clinic/{clinicId}/locations/{locationId}/schedule`. Список slots получает from и to в ISO. Создание и изменение объектов расписания реализованы через POST. Для изменений с версией используется If-Match. Карточкам услуг, сотрудников и ресурсов передаются code, displayName, active и специальные поля. У услуги это durationMinutes, priceAmount и currency, у сотрудника role, у ресурса resourceType.

| Семейство | Контракт |
| --- | --- |
| manual-slots и import | serviceId, необязательные staffId и resourceId, startsAt, endsAt, capacity. При импорте массив slots. Требуется Idempotency-Key |
| working-hours | days с семью элементами weekday, opensAt, closesAt, active |
| periods и periods/{periodId}/cancel | periodType, интервал, необязательные staffId, resourceId и reason. Для VACATION нужен staffId. Блокирующий период закрывает свободные пересекающиеся слоты. Поведение при последующем импорте описано в G-21 |
| slots/{slotId}/blackout и capacity | Версия слота, ключ команды и соответственно причина или capacity. Для проверки доступности учитывать state вместе со счётчиками |
| export-attempts | format JSON или CSV, scope SCHEDULE или SLOTS, rowsCount. Запись факта попытки |
| patients и patients/{patientId} | Соседние пути под префиксом филиала. Для списка q длиной 2–80, limit 1–100, cursor или поиск по administrativeReference с отдельным флагом и ограничением частоты |
| patients/{patientId}/local-profile и /reference | PATCH с If-Match и Idempotency-Key, alias до 80 или administrativeReference до 40 символов. Для очистки соответствующего поля передаётся null. Версия 0 применяется к начальному локальному профилю |

[Матрица G-11](gaps.md#g-11--флаги-двух-слоёв-расходятся) описывает флаги для API и BFF. При выключенных изменениях профиля чтение доступно с действующим флагом реестра и правом чтения.

Ручное подтверждение передаёт событие записи, её версию, область и consentId в `applyManualConfirmationInTransaction`. Версия связи читается под блокировкой в той же транзакции. Для отдельной команды обновления связи по-прежнему нужен `expectedAssociationVersion`. Техническая ошибка или конфликт версий откатывает подтверждение. Отсутствие действующего согласия или политики допускает подтверждение без изменения связи. См. G-07. [Расписание](../../backend/src/booking-core/clinic-schedule.controller.ts) · [Пациенты](../../backend/src/booking-core/clinic-patients-registry.controller.ts) · [Подтверждение и видимость](../../backend/test/clinic-patient-association-producer.integration-spec.ts)

### Визит, результат и дневник

У списка и детали врача префикс `/v1/clinic/{clinicId}/locations/{locationId}/vet/visits`. Доступ определяется clinical.visit.workspace.read. Карточка ищется по holdId, до фиксации визита visitId может быть null. Следующие команды врача требуют UUID в X-Correlation-ID и проверки клинического доступа. Для текстовых полей после trim допустимы 3–8000 символов.

| Метод | Ключи и тело | Результат |
| --- | --- | --- |
| POST /v1/clinic/booking-holds/{holdId}/complete | summary | 200, visitId, holdId, state, slotId, correlationId и clinicalSummary. Повтор использует тот же visit |
| GET /v1/clinic/visits/{visitId}/results | Идентификатор состоявшегося визита | Текущий результат или null и массив дополнений. По /{resultId} доступна отдельная запись |
| POST …/results | Idempotency-Key, clinicalSummary | 201, DRAFT с id и version. Для нового ключа при существующем результате возможен CLINICAL_RESULT_ALREADY_EXISTS |
| PATCH …/results/{resultId} | If-Match, clinicalSummary | Обновляет только DRAFT совпавшей версии. При конфликте прочитать актуальный результат |
| POST …/{resultId}/publish | Идентификаторы визита и результата | 200, PUBLISHED. В транзакции создаётся запись дневника. Повтор сохраняет единственность публикации |
| POST …/{resultId}/amendments | Idempotency-Key, content | Дополнение к PUBLISHED. Повтор с иным текстом отклоняется с IDEMPOTENCY_KEY_REUSED |
| GET /v1/owner/pets/{petId}/diary | Bearer владельца, limit 1–100 по умолчанию 20, offset 0–10000 | Общая лента entries, клинические записи clinicalEntries и page. В Pilot в entries входят только VISIT, RESULT и RESULT_AMENDMENT. В Legacy также доступны DOCUMENT и TELEMED. Фильтр действует до подсчёта page.total. Две выборки имеют разную гранулярность. Приложение показывает clinicalEntries |

[Завершение](../../backend/src/booking-core/clinic-portal.service.ts) · [Результат](../../backend/src/booking-core/clinical-result.service.ts) · [Дневник](../../backend/src/auth/owner-pet.service.ts) · [Чтение в приложении](../../apps/owner-app/src/pets/pet-api.ts)

## События и доставка

Производитель сохраняет в booking_schema.outbox_events тип, идентификатор события, тип и ID агрегата, версию агрегата, корреляцию и payload_json. Поля envelope и их nullable указаны в [словаре](schema.jsonl). Получателю следует сверять тип события, а также различать версию схемы, версию агрегата и идентификатор повтора.

| Источник | Факт и полезные данные | Кто использует |
| --- | --- | --- |
| Создание заявки | booking.hold.created.v1, hold, slot, срок и контекст | История событий. Ожидание само по себе не создаёт Owner-уведомление |
| Решение регистратуры | booking.confirmed.v1 с appointmentId либо booking.hold.released.v1 с reason | Проектор определяет CONFIRMED, REJECTED для CLINIC_DECLINED и CANCELLED для OWNER_CANCELLED. Системное освобождение пропускается |
| Запрос уточнения | booking.notes.requested.v1 с requestedNote и новой версией | В аудите появляется booking.notes.requested. Доставка вопроса владельцу открыта, см. G-08 |
| Обработчик истечения | booking.hold.expired.v1, holdId и slotId | Уведомление EXPIRED и история |
| Расписание | clinic.schedule.service.created.v1, clinic.schedule.slot.created.v1, clinic.schedule.period.cancelled.v1, clinic.schedule.import.completed.v1 и другие события команд | Изменения справочников и занятости прослеживаются в журнале и outbox |
| Завершение приёма | clinical.visit.completed и совместимое notification.push.summary_ready.v1 | Доказательство команды завершения в БД. Отдельное событие готовности требует проверки границы профиля |
| Результат | clinical.result.draft.created, clinical.result.draft.edited, clinical.result.published, clinical.result.amendment.published | Аудит и outbox с идентификатором. Дневник меняется внутри транзакции публикации |

Общий relay забирает доступные строки через FOR UPDATE SKIP LOCKED и аренду на 30 секунд. Подтверждение и повтор сверяют аренду. Лимит — пять попыток. Выборка исключает mis.reservation.requested.v1, payment.acquiring.void.requested.v1, payment.acquiring.capture.requested.v1 и telemed.session.start.requested.v1. Это специализированные потоки совместимости. Общий publish пишет в лог. [Выборка](../../backend/src/outbox/outbox.service.ts) · [Relay](../../backend/src/outbox/outbox-relay.service.ts)

Проектор уведомлений независимо сканирует зафиксированные события пакетами до 100. GET /v1/owner/notifications также запускает проекцию для текущего владельца, затем возвращает notifications с limit 1–100, по умолчанию 50. PATCH /v1/owner/notifications/{notificationId}/read возвращает свою запись с отметкой прочтения. Квитанция email имеет собственный lease_token и срок 30 секунд, конечная неудача отделена от прочтения уведомления. [Репозиторий](../../backend/src/notifications/notification-foundation.repository.ts) · [HTTP](../../backend/src/notifications/owner-notifications.controller.ts)

## Повтор, конфликт и ошибка

- **Повтор после таймаута** сохраняет намерение и ключ. Новый выбор слота либо другое решение требует нового ключа. У создания hold сравнивается отпечаток запроса. После локального исправления G-22 у confirm, decline и request-notes сервер проверяет сотрудника, команду, заявку, If-Match и нормализованный текст. При расхождении возвращается 409 IDEMPOTENCY_PAYLOAD_CONFLICT. У updateWorkingHours ключ сотрудника связан с клиникой, филиалом и нормализованной неделей. У createDraft в пределах визита сверяются автор и исходный текст, а при точном повторе возвращается текущее представление результата. Для amend ключ действует в пределах заключения. Смена текста в обеих клинических командах приводит к 409 IDEMPOTENCY_KEY_REUSED. См. G-22.
- **Версия** относится к изменяемому объекту. expectedSlotVersion защищает создание, If-Match применяется к версии hold, записи справочника, локального профиля или результата по конкретному пути. X-Correlation-ID нужен для трассировки. Правила его обязательности различаются.
- **Ошибки**. 400 указывает на неподходящий формат, 401 на отсутствие действующей аутентификации, 403 на запрет действия, 404 на отсутствие объекта, скрытую область или закрытый путь. 409 требует различать устаревшие данные, конфликт ключа и кратковременную блокировку. Для SLOT_LOCKED_RETRY при создании учесть Retry-After. 422 возможен при истечении или недопустимом переходе. При 429 соблюдать срок повторной попытки. Сетевой обрыв и 5xx требуют установить исход до новой команды. [Доменные ошибки](../../backend/src/common/domain-error.ts) · [HTTP-фильтр](../../backend/src/common/booking-error.filter.ts)
- **Граница транзакции** существенна для интерпретации ошибок. Ветвь с throw внутри withTransaction откатывает предварительные записи этой транзакции, включая попытку сохранить ошибку в idempotency_records. Последующий worker может зафиксировать другой этап независимо. См. G-09.
