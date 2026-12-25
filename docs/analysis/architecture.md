# Архитектура и стек локальной реализации

Два пользовательских приложения обращаются к модульному backend на NestJS. Границы предметных сервисов проходят внутри одного приложения. Общая PostgreSQL позволяет сохранить решение клиники, изменение счётчиков, запись и события в одной транзакции. Часть действий выполняют обработчики по расписанию. В [NestRoot](../../backend/src/nest-root-full.ts) видна композиция модулей, в [main.ts](../../backend/src/main.ts) — запуск HTTP-сервера, CORS, валидация, обработка ошибок и Swagger.

```mermaid
flowchart LR
  Mobile["Owner App · iOS / Android"] -->|HTTPS · Bearer| API
  Web["Owner Web"] -->|cookie| Bridge["Expo API route · /api/owner"]
  Bridge -->|Bearer| API["NestJS · /v1"]
  Clinic["Регистратура, врач, платформа"] -->|cookie| Portal["Next.js · страницы и BFF"]
  Portal -->|Bearer| API
  API --> Auth["Auth · роли и сессии"]
  API --> Catalog["PublicCatalog · OwnerHome"]
  API --> Core["BookingCore · расписание, CRM и визиты"]
  API --> Ops["Health · Observability"]
  API --> Inbox["Notifications"]
  Auth -->|OTP_DELIVERY_PORT| Stub["Детерминированная заглушка"]
  Auth & Catalog & Core & Ops & Inbox --> DB[("PostgreSQL")]
  Jobs["Истечение hold, проекция уведомлений, outbox"] <--> DB
  API -. LEGACY_COMPAT .-> Extensions["МИС, платежи, страхование, телемед, экстренные маршруты"]
```

Стрелки показывают логические вызовы. Конкретная схема транспорта и хост задаются средой. BFF означает серверную часть клиентского приложения, которая проверяет сессию и пересылает разрешённый запрос. Одно действие может затрагивать несколько модулей без дополнительного HTTP-вызова.

## Компоненты

| Компонент | Стек по manifest | Ответственность и точки входа |
| --- | --- | --- |
| Owner App | TypeScript, Expo ~57.0.25, React Native 0.86.3, React 19.2.3, Expo Router, TanStack Query 5, SecureStore | Вход, выбор питомца, каталог, проверка заявки, записи и дневник. Основные экраны переключаются внутри одной авторизованной страницы. [Manifest](../../apps/owner-app/package.json) · [экран](<../../apps/owner-app/src/app/(app)/index.tsx>) · [API](../../apps/owner-app/src/api/client.ts) |
| Owner Web | React Native Web, Expo API routes, серверный bridge | Тот же пользовательский путь в браузере. Разрешённые пары «метод + путь», проверка источника изменений и проксирование сессии. [Клиент](../../apps/owner-app/src/api/client.web.ts) · [bridge](../../apps/owner-app/src/server/owner-web-bridge.ts) |
| Clinic Portal | Next.js ^16.2.9, React ^19.2.0, TypeScript, jose 6 | Контекст /clinics/{clinicId}/locations/{locationId}, очередь, расписание, реестры, врач, ops. Серверные страницы и /api используют cookie и контракт Nest. [Manifest](../../apps/clinic-portal/package.json) · [обработчики](../../apps/clinic-portal/app/api) · [доступ](../../apps/clinic-portal/lib/auth/effective-session.ts) |
| Backend | Node.js, TypeScript, NestJS 11, Express, class-validator, class-transformer, JWT, Swagger, Schedule | HTTP-команды и чтение, проверка ролей, доменные сервисы, таймеры и диагностика. [Manifest](../../backend/package.json) · [модули записи](../../backend/src/booking-core/booking-core.module.ts) |
| Хранение | PostgreSQL, pg ^8.22.0, pgcrypto, node-pg-migrate 8 | Параметризованный SQL и транзакции DatabaseService, схемы по предметным областям, триггеры и индексы. [Доступ к БД](../../backend/src/database/database.service.ts) · [модель](database.md) |
| Проверки | Jest, ts-jest, Supertest, Playwright, тесты приложений | Изолированные проверки домена, HTTP с PostgreSQL и сценарии браузера. [Backend](../../backend/test) · [портал](../../apps/clinic-portal/tests/e2e) · [Owner](../../apps/owner-app/package.json) |

Первый мобильный клиент находится в [apps/owner-app](../../apps/owner-app). Flutter-проект apps/owner_mobile и статические прототипы служат историческим и визуальным материалом. Внешние возможности устанавливаются по подключению модуля, конфигурации, потребителю и факту исполнения.

## Кто принимает решение и где остаются данные

| Решение | Владелец операции | Чтение и побочные эффекты |
| --- | --- | --- |
| Кто обращается и где ему разрешено работать | AuthModule, JwtAuthGuard, CapabilityEvaluatorService, ClinicEmployeeAccessService | Сессия владельца или JWT, членства и характеристики конкретного ресурса. [Матрица](../../backend/src/auth/capability.ts) |
| Что можно предложить владельцу | PublicCatalogService | Читает активные услуги, филиалы и остаток слота. Снимок может устареть до записи. [Выборки](../../backend/src/public-catalog/public-catalog.service.ts) |
| Какое время доступно для продажи | ClinicScheduleService | Справочники, часы, периоды, места и аудит. Действия с расписанием не выдают полномочия сотруднику. [Сервис](../../backend/src/booking-core/clinic-schedule.service.ts) |
| Кому досталось место | BookingHoldCreationService, BookingSecurityService, BookingService.expireHolds | Создание блокирует питомца, затем слот. Подтверждение сверяет права, очередь, срок и версию, создаёт appointment. Истечение использует блокировку с пропуском занятых строк. [Создание](../../backend/src/booking-core/booking-hold-creation.service.ts) · [решение](../../backend/src/booking-core/booking-security.service.ts) · [истечение](../../backend/src/booking-core/booking.service.ts) |
| Что видит регистратура | ClinicQueueService, ClinicAppointmentsRegistryService, ClinicPatientsRegistryService, ClinicWorkspaceHomeService | Ожидающие hold, подтверждённые записи и пациенты имеют разные ключи и основания выдачи. Сводка читает время и часовой пояс на сервере. [Сводка](../../backend/src/booking-core/clinic-workspace-home.service.ts) |
| Когда возникает пациент филиала | ClinicPatientAssociationLifecycleService | Подтверждение и согласие дают основание для связи в пределах срока политики. Ревизии и квитанции сохраняют версию и источник. Локальный профиль отделён от карточки владельца. [Жизненный цикл](../../backend/src/booking-core/clinic-patient-association-lifecycle.service.ts) |
| Состоялся ли приём и что опубликовано | ClinicPortalService.completeAppointment, ClinicalResultService | Визит фиксирует завершение. Результат проходит стадию черновика и публикации. Дополнение имеет отдельный идентификатор. [Приём](../../backend/src/booking-core/clinic-portal.service.ts) · [результат](../../backend/src/booking-core/clinical-result.service.ts) |
| Как сообщить исход | OwnerAppointmentsService, BookingHoldReadService, OwnerPetService и NotificationFoundationRepository | Независимые проекции читают hold, аудит, клинические источники и outbox. Разные правила интерпретации отражены в G-06, G-10, G-15–17. [Проекция записей](../../backend/src/auth/owner-appointments.service.ts) · [уведомления](../../backend/src/notifications/notification-foundation.repository.ts) |

## Доступ

- **Посетитель** может читать публичный каталог. Отдельные запросы используют OptionalJwtAuthGuard и персонализированный контекст. Приватный каталог, записи и дневник требуют OWNER. Сервер проверяет ownership по данным ресурса.
- **CLINIC_RECEPTIONIST и CLINIC_ADMIN** имеют в матрице права чтения очереди, записей, административных данных пациента, расписания, качества, истории и hold, а также изменения локального профиля. Команды решения очереди и редактирования расписания используют собственные проверки роли и активного членства. Полномочие в матрице ещё требует соответствующего пути и настроек.
- **CLINIC_VETERINARIAN** получает clinical.visit.workspace.read и clinical.visit.complete. Работа с результатом проверяет визит и его область. Список приёмов ограничен филиалом. Отдельная роль руководителя клиники в [enum ролей](../../backend/src/auth/auth.types.ts) отсутствует.
- **PLATFORM_ADMIN и SECURITY_AUDITOR** читают оперативные показатели и события аудита. Для **SYSTEM_WORKER** предусмотрен внутренний путь истечения. Для него [WorkerAuthGuard](../../backend/src/auth/worker-auth.guard.ts) поддерживает ServiceBearer или JWT с ролью работника.
- TELEMED_VETERINARIAN относится к отдельной очереди совместимости. Присутствие GUEST, SUPPORT_L1, SUPPORT_L2, FINANCE_OPERATOR и INSURANCE_OPERATOR в enum само по себе не доказывает доступ к клиническим операциям. Для конкретного запроса проверяются [декораторы](api.md), [механизм прав](../../backend/src/auth/capability-evaluator.service.ts) и проверки предметного сервиса.

## Профили и зависимости запуска

| Параметр | Что меняет | Что проверить |
| --- | --- | --- |
| MVP_SCOPE_PROFILE | Для backend и портала по умолчанию LEGACY_COMPAT. Явный PILOT_V1 исключает пять модулей, выбирает ограниченный контроллер питомцев и включает фильтры путей | Сверить оба процесса, ответ /v1/health и маршруты в [реестре](api.md). [Backend](../../backend/src/config/mvp-scope.config.ts) · [портал](../../apps/clinic-portal/lib/config/mvp-product-scope.ts) |
| CAPABILITY_EVALUATOR_V1 и варианты *_READ_CAPABILITY_V1 | Переключение отдельных чтений на централизованную авторизацию | Для API и конкретной роли проверить активную ветвь. [Флаги](../../backend/src/config/feature-flags.config.ts) |
| PORTAL_V50_SHELL и CLINIC_V50_WORKSPACE_HOME | Оболочка и рабочая сводка. Есть совместимый вариант PORTAL_V51_SHELL | Для сводки нужны разрешённая оболочка и включённая главная. [Настройки портала](../../apps/clinic-portal/app/design-system/feature-flags.ts) |
| VETHELP_CLINIC_APPOINTMENTS_REGISTRY, VETHELP_CLINIC_PATIENTS_REGISTRY, VETHELP_CLINIC_PATIENT_ADMIN_MUTATIONS, VETHELP_CLINIC_PATIENT_ADMIN_REFERENCE_SEARCH | Выдача реестров, изменение локальных полей и поиск по номеру. Значения функций конфигурации по умолчанию false | Сверять на BFF и в каждом методе backend отдельно, см. G-11. [Конфигурация](../../backend/src/config.ts) |
| VETHELP_CLINIC_PATIENT_VISIBILITY_POLICY_VERSION и VETHELP_CLINIC_PATIENT_VISIBILITY_DAYS | Версия политики и окно видимости | Проверить согласие, статус и срок по времени БД. Дни тестовой фикстуры не задают политику пилота |
| WORKERS_ENABLED | Управляет автоматическими обработчиками, по умолчанию включён | Измерять задержку освобождения мест и проекций. Отдельно учитывать ручной внутренний вызов и проекцию при чтении |
| FEATURE_MIS_INTEGRATION, FEATURE_ONLINE_PAYMENTS, FEATURE_EMERGENCY_OPS | В расширенной композиции управляют возможностями МИС, платежей и экстренного контура | В PILOT_V1 значения перекрывает профиль. Для старых данных проверить также проекции общих сервисов |

## Пределы согласованности

Изменения через DatabaseService используют общий клиент до COMMIT, исключение ведёт к ROLLBACK. Внутри транзакции может появиться запись outbox. Проектор и клиентские повторные чтения работают после фиксации и могут отставать. Идемпотентность HTTP-команды, уникальность доменного результата и дедупликация доставки проверяются по разным ключам. Наличие строки outbox не доказывает получение сообщения владельцем.

Сводка рабочего места поддерживает частичные результаты. Для её очереди и записей применяются отдельные точки сохранения транзакции. Состояние NOT_AUTHORIZED требует проверить права, NOT_CONFIGURED отражает доступность функции, DEGRADED сообщает о технической проблеме. При принятии решения по заявке нужно использовать актуальную версию из очереди.

В реализации есть trace middleware, сбор метрик API, журнал отказов, отдельная телеметрия реестра и рабочей сводки. Путь /health или /v1/health обращается к БД за временем, возвращает профиль, опциональные возможности и состояние обработки истечения. Успешный ответ ограничен этой проверкой. [Диагностика](../../backend/src/health.controller.ts) · [SLO и аудит](../../backend/src/observability/ops-slo.controller.ts)
