# Интеграция Vetora и CRM для гостевой записи

Действующие правила определяет [контракт гостевой записи](GUEST-BOOKING-CONTRACT.md).
Vetora Web и рабочая CRM в `apps/clinic-portal` используют одну запись
Booking Core. Сотрудник работает в журнале своего филиала. Владелец видит
публичную проекцию той же записи по квитанции.

## Контракт обмена

| Действие | API | Идентификаторы и права |
| --- | --- | --- |
| Клиника публикует окно | `POST /v1/clinic/:clinicId/locations/:locationId/schedule/manual-slots` | Сессия сотрудника, разрешение на расписание и активный доступ к филиалу. |
| Vetora показывает свободные окна | `GET /v1/public/clinic-catalog/:clinicId/locations/:locationId/services/:serviceId/availability` | Анонимный запрос. Окна активной услуги публикуются с `slotId`, `expectedVersion`, локальными датой и временем. |
| Владелец отправляет заявку | `POST /v1/guest/booking-contexts`, затем `POST /v1/guest/booking-holds` | Контекст связывает клинику, филиал и услугу. Отправка по `X-Guest-Receipt` и `Idempotency-Key` через ≥1 с. Команда содержит `slotId`, `expectedSlotVersion` и согласия `GUEST_BOOKING_V1`. |
| CRM читает очередь | `GET /v1/clinic/:clinicId/locations/:locationId/booking-queue` | `CLINIC_RECEPTIONIST` или `CLINIC_ADMIN` с активным доступом к филиалу. Запись в очереди несёт `holdId` и свою версию. |
| CRM подтверждает или отклоняет заявку | `POST /v1/clinic/booking-holds/:holdId/confirm` или `/decline` | Роль и филиал проверяются заново. Команда использует `Idempotency-Key` и `If-Match` с версией заявки. |
| CRM просматривает или отменяет приём | `GET /v1/clinic/:clinicId/locations/:locationId/appointments/:appointmentId`, `POST .../appointments/:appointmentId/cancel` | Приём имеет отдельные `appointmentId` и версию. Для отмены используется версия приёма. |
| Vetora показывает результат | `GET /v1/guest/booking-status` | Доступ по `X-Guest-Receipt`. Ответ содержит `holdId`, `slotId`, `aggregateVersion`, статус и публичные данные приёма. |

Vetora Web проксирует разрешённые публичные маршруты через тот же origin.
Сотрудники CRM используют свою серверную сессию. Клиническое завершение
подчиняется отдельным правам врача и правилам идентификации пациента.
Гостевая квитанция предоставляет доступ к статусу заявки.

## Модель данных и переходы

`appointment_slots.id` связывает расписание и `booking_holds.slot_id`.
Гостевая запись имеет `subject_kind=GUEST` и `guest_context_id`.
Обычные `owner_id` и `pet_id` отсутствуют. После подтверждения
`appointments.hold_id` указывает на ту же заявку и сохраняет тип субъекта.
Версии слота, заявки и приёма независимы.

```mermaid
stateDiagram-v2
    [*] --> MANUAL_CONFIRM_PENDING: гостевая заявка
    [*] --> CONFIRMED: автоматическое подтверждение
    MANUAL_CONFIRM_PENDING --> CONFIRMED: CRM подтверждает
    MANUAL_CONFIRM_PENDING --> RELEASED: CRM отклоняет
    MANUAL_CONFIRM_PENDING --> EXPIRED: срок окна истёк
    MANUAL_CONFIRM_PENDING --> SLA_BREACHED: срок подтверждения истёк
```

| Состояние в Booking Core | В Vetora |
| --- | --- |
| `MANUAL_CONFIRM_PENDING` | `PENDING_CONFIRMATION` — клиника ещё не подтвердила заявку |
| `CONFIRMED` | `CONFIRMED` — запись подтверждена клиникой |
| `RELEASED` с событием аудита `booking.declined` | `REJECTED` — клиника отклонила заявку |
| `RELEASED` без отклонения или приём `CANCELLED` / `CLINIC_CANCELLED` | `CANCELLED` — запись отменена |
| `EXPIRED` или `SLA_BREACHED` | `EXPIRED` — срок заявки истёк |

Отмена приёма считывается из статуса `appointments`. Публичная проекция
учитывает её поверх статуса заявки. Подтверждение и отклонение выполняются
в серверной транзакции с проверкой вместимости, версии и применимого
порядка очереди. CRM читает агрегат, созданный гостевым запросом. Vetora
отображает серверную проекцию переходов.

Перед отправкой Web сохраняет квитанцию без контактных данных. Вкладка
хранит до пяти действующих квитанций. При неоднозначном ответе Web
проверяет результат чтением статуса и уточняет срок доступа по ответу
сервера. Предыдущие действующие квитанции сохраняются.

## Включение и откат

Обычный запуск Vetora Web использует подключённый каталог. Интеграция
совместима с текущими API и моделями. Откат версии Web оставляет уже
сохранённые заявки в Booking Core. При размещении за общим прокси надо
учесть ограничение запросов по адресу источника.
