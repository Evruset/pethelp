# Реестр HTTP-операций NestJS

Номер API — локальный идентификатор среза. Для интеграции используйте метод и путь. Данные получены из контроллеров двух профилей и сопоставлены с OpenAPI. В колонке Pilot показано действие глобального профильного фильтра для шаблона маршрута. У `pass` сохраняются все проверки роли, области, настроек и состояния. `blocked` означает 404 на уровне профиля. `excluded` означает отсутствие в данной композиции Pilot.

Колонка доступа показывает декларации @Roles либо guards, когда список ролей отсутствует. Прочерк означает отсутствие этой метаинформации. Дополнительные проверки внутри обработчика описаны в [контрактах](contracts.md). Для общих маршрутов показаны данные Pilot. Оба варианта, аргументы контроллера, схемы запросов и объявленные HTTP-ответы доступны в [http.jsonl](http.jsonl) и [dto.jsonl](dto.jsonl).

## Состояние системы, идентификация и питомцы

| Связь | Метод и путь | Pilot | Роли или guards | Обработчик |
| --- | --- | --- | --- | --- |
| API-001<br>UC-55 | `GET /health` | pass | — | [HealthController.health](../../backend/src/health.controller.ts) |
| API-002<br>UC-55 | `GET /v1/health` | pass | — | [HealthController.health](../../backend/src/health.controller.ts) |
| API-003<br>UC-56 | `GET /v1/ops/slo-snapshot` | pass | PLATFORM_ADMIN, SECURITY_AUDITOR | [OpsSloController.snapshot](../../backend/src/observability/ops-slo.controller.ts) |
| API-004<br>UC-56 | `GET /v1/ops/audit-events` | pass | PLATFORM_ADMIN, SECURITY_AUDITOR | [OpsSloController.auditEvents](../../backend/src/observability/ops-slo.controller.ts) |
| API-005<br>UC-01 | `POST /v1/auth/otp/request` | pass | — | [OwnerAuthController.requestOtp](../../backend/src/auth/owner-auth.controller.ts) |
| API-006<br>UC-01 | `POST /v1/auth/otp/resend` | pass | — | [OwnerAuthController.resendOtp](../../backend/src/auth/owner-auth.controller.ts) |
| API-007<br>UC-02 | `POST /v1/auth/otp/verify` | pass | — | [OwnerAuthController.verifyOtp](../../backend/src/auth/owner-auth.controller.ts) |
| API-008<br>UC-03 | `POST /v1/auth/logout` | pass | — | [OwnerAuthController.logout](../../backend/src/auth/owner-auth.controller.ts) |
| API-009<br>UC-03 | `GET /v1/owner/me` | pass | OWNER | [OwnerProfileController.profile](../../backend/src/auth/owner-auth.controller.ts) |
| API-010<br>UC-22 | `GET /v1/owner/appointments` | pass | OWNER | [OwnerProfileController.listAppointments](../../backend/src/auth/owner-auth.controller.ts) |
| API-011<br>UC-22 | `GET /v1/owner/bookings` | pass | OWNER | [OwnerProfileController.listBookings](../../backend/src/auth/owner-auth.controller.ts) |
| API-012<br>UC-22 | `GET /v1/owner/appointments/{holdId}` | pass | OWNER | [OwnerProfileController.appointmentDetail](../../backend/src/auth/owner-auth.controller.ts) |
| API-013<br>UC-22 | `GET /v1/owner/bookings/{holdId}` | pass | OWNER | [OwnerProfileController.bookingDetail](../../backend/src/auth/owner-auth.controller.ts) |
| API-014<br>UC-08 | `GET /v1/owner/pets` | pass | OWNER | [OwnerPetMvpController.list](../../backend/src/auth/owner-pet-mvp.controller.ts) |
| API-015<br>UC-50 | `GET /v1/owner/pets/{petId}/diary` | pass | OWNER | [OwnerPetMvpController.diary](../../backend/src/auth/owner-pet-mvp.controller.ts) |
| API-016<br>UC-08 | `GET /v1/owner/pets/{petId}` | pass | OWNER | [OwnerPetMvpController.read](../../backend/src/auth/owner-pet-mvp.controller.ts) |
| API-017<br>UC-07 | `POST /v1/owner/pets` | pass | OWNER | [OwnerPetMvpController.create](../../backend/src/auth/owner-pet-mvp.controller.ts) |
| API-018<br>UC-03, UC-04 | `GET /v1/auth/session` | pass | JwtAuthGuard | [EffectiveSessionController.read](../../backend/src/auth/effective-session.controller.ts) |

## Клинические результаты и команды записи

| Связь | Метод и путь | Pilot | Роли или guards | Обработчик |
| --- | --- | --- | --- | --- |
| API-019<br>UC-47, UC-49 | `GET /v1/clinic/visits/{visitId}/results` | pass | CLINIC_VETERINARIAN | [ClinicalResultController.current](../../backend/src/booking-core/clinical-result.controller.ts) |
| API-020<br>UC-47 | `POST /v1/clinic/visits/{visitId}/results` | pass | CLINIC_VETERINARIAN | [ClinicalResultController.create](../../backend/src/booking-core/clinical-result.controller.ts) |
| API-021<br>UC-47 | `GET /v1/clinic/visits/{visitId}/results/{resultId}` | pass | CLINIC_VETERINARIAN | [ClinicalResultController.read](../../backend/src/booking-core/clinical-result.controller.ts) |
| API-022<br>UC-47 | `PATCH /v1/clinic/visits/{visitId}/results/{resultId}` | pass | CLINIC_VETERINARIAN | [ClinicalResultController.update](../../backend/src/booking-core/clinical-result.controller.ts) |
| API-023<br>UC-48 | `POST /v1/clinic/visits/{visitId}/results/{resultId}/publish` | pass | CLINIC_VETERINARIAN | [ClinicalResultController.publish](../../backend/src/booking-core/clinical-result.controller.ts) |
| API-024<br>UC-49 | `POST /v1/clinic/visits/{visitId}/results/{resultId}/amendments` | pass | CLINIC_VETERINARIAN | [ClinicalResultController.amend](../../backend/src/booking-core/clinical-result.controller.ts) |
| API-025<br>UC-10 | `GET /v1/clinic-locations/{clinicLocationId}/slots` | pass | — | [BookingController.listSlots](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-026<br>UC-12, UC-14, UC-15 | `POST /v1/booking-holds` | pass | OWNER | [BookingController.createHold](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-027<br>UC-15, UC-16, UC-17 | `GET /v1/booking-holds/{holdId}` | pass | OWNER, CLINIC_RECEPTIONIST, CLINIC_ADMIN, SYSTEM_WORKER | [BookingController.getHold](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-028<br>UC-58 | `POST /v1/booking-holds/{holdId}/release` | blocked | OWNER, SYSTEM_WORKER | [BookingController.releaseHold](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-029<br>UC-58 | `POST /v1/booking-holds/{holdId}/cancellation-requests` | blocked | OWNER | [BookingController.requestCancellation](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-030<br>UC-18, UC-40 | `POST /v1/clinic/booking-holds/{holdId}/confirm` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [BookingController.confirmManualHold](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-031<br>UC-19 | `POST /v1/clinic/booking-holds/{holdId}/decline` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [BookingController.declineManualHold](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-032<br>UC-20 | `POST /v1/clinic/booking-holds/{holdId}/request-notes` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [BookingController.requestOwnerNotes](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-033<br>UC-57 | `GET /v1/owner/bookings/{bookingId}/alternative` | pass | OWNER | [OwnerBookingCancellationController.alternative](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-034<br>UC-57 | `POST /v1/owner/bookings/{bookingId}/alternative/{proposalId}/accept` | pass | OWNER | [OwnerBookingCancellationController.acceptAlternative](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-035<br>UC-57 | `POST /v1/owner/bookings/{bookingId}/alternative/{proposalId}/decline` | pass | OWNER | [OwnerBookingCancellationController.declineAlternative](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-036<br>UC-23, UC-24 | `POST /v1/owner/bookings/{holdId}/cancel` | pass | OWNER | [OwnerBookingCancellationController.cancel](../../backend/src/booking-core/booking.controller.secure.ts) |
| API-037<br>UC-57 | `POST /v1/clinic/booking-holds/{holdId}/alternative-slot` | blocked | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicPortalController.proposeAlternativeSlot](../../backend/src/booking-core/clinic-portal.controller.ts) |
| API-038<br>UC-57 | `POST /v1/booking-holds/{holdId}/alternative-slot/accept` | pass | OWNER | [ClinicPortalController.acceptAlternativeSlot](../../backend/src/booking-core/clinic-portal.controller.ts) |
| API-039<br>UC-46 | `POST /v1/clinic/booking-holds/{holdId}/complete` | pass | CLINIC_VETERINARIAN | [ClinicPortalController.completeAppointment](../../backend/src/booking-core/clinic-portal.controller.ts) |

## Реестры, качество и очередь

| Связь | Метод и путь | Pilot | Роли или guards | Обработчик |
| --- | --- | --- | --- | --- |
| API-040<br>UC-25 | `GET /v1/clinic/{clinicId}/locations/{locationId}/appointments` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicAppointmentsRegistryController.list](../../backend/src/booking-core/clinic-appointments-registry.controller.ts) |
| API-041<br>UC-25 | `GET /v1/clinic/{clinicId}/locations/{locationId}/appointments/{appointmentId}` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicAppointmentsRegistryController.detail](../../backend/src/booking-core/clinic-appointments-registry.controller.ts) |
| API-042<br>UC-42, UC-44 | `GET /v1/clinic/{clinicId}/locations/{locationId}/patients` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicPatientsRegistryController.list](../../backend/src/booking-core/clinic-patients-registry.controller.ts) |
| API-043<br>UC-42 | `GET /v1/clinic/{clinicId}/locations/{locationId}/patients/{patientId}` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicPatientDetailController.detail](../../backend/src/booking-core/clinic-patient-detail.controller.ts) |
| API-044<br>UC-43 | `PATCH /v1/clinic/{clinicId}/locations/{locationId}/patients/{patientId}/local-profile` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicPatientLocalAliasController.update](../../backend/src/booking-core/clinic-patient-local-alias.controller.ts) |
| API-045<br>UC-44 | `PATCH /v1/clinic/{clinicId}/locations/{locationId}/patients/{patientId}/local-profile/reference` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicPatientAdministrativeReferenceController.update](../../backend/src/booking-core/clinic-patient-administrative-reference.controller.ts) |
| API-046<br>UC-59 | `GET /v1/clinic/{clinicId}/locations/{locationId}/quality-dashboard` | blocked | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicQualityController.dashboard](../../backend/src/booking-core/clinic-quality.controller.ts) |
| API-047<br>UC-17 | `GET /v1/clinic/{clinicId}/locations/{locationId}/booking-queue` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicQueueController.getManualConfirmationQueue](../../backend/src/booking-core/clinic-queue.controller.ts) |
| API-048<br>UC-59 | `GET /v1/clinic/{clinicId}/locations/{locationId}/booking-holds/{holdId}/audit-trail` | blocked | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicQueueController.getHoldAuditTrail](../../backend/src/booking-core/clinic-queue.controller.ts) |

## Расписание и сводка

| Связь | Метод и путь | Pilot | Роли или guards | Обработчик |
| --- | --- | --- | --- | --- |
| API-049<br>UC-30 | `GET /v1/clinic/{clinicId}/locations/{locationId}/schedule/slots` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.listSlots](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-050<br>UC-39 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/export-attempts` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.recordExportAttempt](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-051<br>UC-36 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/manual-slots` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.createManualSlot](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-052<br>UC-31 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/services` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.createService](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-053<br>UC-31 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/services/{serviceId}` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.updateService](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-054<br>UC-32 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/staff` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.createStaff](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-055<br>UC-32 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/staff/{staffId}` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.updateStaff](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-056<br>UC-33 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/resources` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.createResource](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-057<br>UC-33 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/resources/{resourceId}` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.updateResource](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-058<br>UC-35 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/periods` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.createPeriod](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-059<br>UC-35 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/periods/{periodId}/cancel` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.cancelPeriod](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-060<br>UC-37 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/import` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.importManualSlots](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-061<br>UC-34 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/working-hours` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.updateWorkingHours](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-062<br>UC-38 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/slots/{slotId}/blackout` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.blackoutSlot](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-063<br>UC-38 | `POST /v1/clinic/{clinicId}/locations/{locationId}/schedule/slots/{slotId}/capacity` | pass | CLINIC_RECEPTIONIST, CLINIC_ADMIN | [ClinicScheduleController.updateSlotCapacity](../../backend/src/booking-core/clinic-schedule.controller.ts) |
| API-064<br>UC-04, UC-06 | `GET /v1/clinic/{clinicId}/locations/{locationId}/workspace-home` | pass | JwtAuthGuard | [ClinicWorkspaceHomeController.read](../../backend/src/booking-core/clinic-workspace-home.controller.ts) |

## История, визиты, уведомления и фоновые задачи

| Связь | Метод и путь | Pilot | Роли или guards | Обработчик |
| --- | --- | --- | --- | --- |
| API-065<br>UC-57 | `GET /v1/booking-holds/{holdId}/alternative` | blocked | OWNER | [OwnerAlternativeSnapshotController.getAlternative](../../backend/src/booking-core/owner-alternative-snapshot.controller.ts) |
| API-066<br>UC-26 | `GET /v1/booking-holds/{holdId}/history` | pass | OWNER, CLINIC_RECEPTIONIST, CLINIC_ADMIN | [BookingEventReplayController.getHistory](../../backend/src/booking-core/booking-event-replay.controller.ts) |
| API-067<br>UC-26 | `GET /v1/booking-holds/{holdId}/events` | pass | OWNER, CLINIC_RECEPTIONIST, CLINIC_ADMIN, SYSTEM_WORKER | [BookingEventReplayController.getReplay](../../backend/src/booking-core/booking-event-replay.controller.ts) |
| API-068<br>UC-45 | `GET /v1/clinic/{clinicId}/locations/{locationId}/vet/visits` | pass | JwtAuthGuard | [VeterinarianVisitReadController.list](../../backend/src/booking-core/veterinarian-visit-read.controller.ts) |
| API-069<br>UC-45 | `GET /v1/clinic/{clinicId}/locations/{locationId}/vet/visits/{holdId}` | pass | JwtAuthGuard | [VeterinarianVisitReadController.detail](../../backend/src/booking-core/veterinarian-visit-read.controller.ts) |
| API-070<br>UC-52 | `GET /v1/owner/notifications` | pass | OWNER | [OwnerNotificationsController.list](../../backend/src/notifications/owner-notifications.controller.ts) |
| API-071<br>UC-52 | `PATCH /v1/owner/notifications/{notificationId}/read` | pass | OWNER | [OwnerNotificationsController.markRead](../../backend/src/notifications/owner-notifications.controller.ts) |
| API-072<br>UC-21 | `POST /internal/workers/expire-holds` | pass | WorkerAuthGuard | [WorkerRoutesController.expireHolds](../../backend/src/internal/worker-routes.controller.ts) |

## Каталог и главная

| Связь | Метод и путь | Pilot | Роли или guards | Обработчик |
| --- | --- | --- | --- | --- |
| API-073<br>UC-09 | `GET /v1/catalog/clinic-locations` | pass | — | [PublicCatalogController.listClinicLocations](../../backend/src/public-catalog/public-catalog.controller.ts) |
| API-074<br>UC-09 | `GET /v1/clinics` | pass | OptionalJwtAuthGuard | [PublicClinicController.listClinics](../../backend/src/public-catalog/public-catalog.controller.ts) |
| API-075<br>UC-09 | `GET /v1/clinics/{clinicId}` | pass | OptionalJwtAuthGuard | [PublicClinicController.readClinic](../../backend/src/public-catalog/public-catalog.controller.ts) |
| API-076<br>UC-09, UC-12 | `GET /v1/clinics/{clinicId}/doctors` | pass | OptionalJwtAuthGuard | [PublicClinicController.listDoctors](../../backend/src/public-catalog/public-catalog.controller.ts) |
| API-077<br>UC-09 | `GET /v1/doctors/{doctorId}` | pass | OptionalJwtAuthGuard | [PublicClinicController.readDoctor](../../backend/src/public-catalog/public-catalog.controller.ts) |
| API-078<br>UC-09 | `GET /v1/clinics/{clinicId}/locations` | pass | OptionalJwtAuthGuard | [PublicClinicController.listClinicLocations](../../backend/src/public-catalog/public-catalog.controller.ts) |
| API-079<br>UC-09 | `GET /v1/clinic-locations/{locationId}/services` | pass | OptionalJwtAuthGuard | [PublicClinicController.listLocationServices](../../backend/src/public-catalog/public-catalog.controller.ts) |
| API-080<br>UC-10 | `GET /v1/clinic-locations/{locationId}/availability` | pass | OptionalJwtAuthGuard | [PublicClinicController.readAvailability](../../backend/src/public-catalog/public-catalog.controller.ts) |
| API-081<br>UC-10 | `GET /v1/clinic-locations/{locationId}/booking-options` | pass | OptionalJwtAuthGuard | [PublicClinicController.readBookingOptions](../../backend/src/public-catalog/public-catalog.controller.ts) |
| API-082<br>UC-11 | `GET /v1/owner/clinic-catalog` | pass | OWNER | [OwnerClinicCatalogController.list](../../backend/src/public-catalog/owner-clinic-catalog.controller.ts) |
| API-083<br>UC-11 | `GET /v1/owner/clinic-catalog/{clinicId}/locations/{locationId}` | pass | OWNER | [OwnerClinicCatalogController.detail](../../backend/src/public-catalog/owner-clinic-catalog.controller.ts) |
| API-084<br>UC-12, UC-13 | `GET /v1/owner/clinic-catalog/{clinicId}/locations/{locationId}/services/{serviceId}/availability` | pass | OWNER | [OwnerClinicCatalogController.availability](../../backend/src/public-catalog/owner-clinic-catalog.controller.ts) |
| API-085<br>UC-05 | `GET /v1/owner/home` | pass | OWNER | [OwnerHomeController.read](../../backend/src/owner-home/owner-home.controller.ts) |

## Дополнительные маршруты LEGACY_COMPAT

| Связь | Метод и путь | Pilot | Роли или guards | Обработчик |
| --- | --- | --- | --- | --- |
| API-086<br>UC-61 | `GET /v1/owner/pets/{petId}/documents/{documentId}` | excluded | OWNER | [OwnerPetController.documentMetadata](../../backend/src/auth/owner-pet.controller.ts) |
| API-087<br>UC-60 | `GET /v1/owner/pets/{petId}/care-summary` | excluded | OWNER | [OwnerPetController.careSummary](../../backend/src/auth/owner-pet.controller.ts) |
| API-088<br>UC-61 | `POST /v1/owner/pets/{petId}/documents` | excluded | OWNER | [OwnerPetController.uploadDocumentPhoto](../../backend/src/auth/owner-pet.controller.ts) |
| API-089<br>UC-60 | `POST /v1/owner/pets/{petId}/photo` | excluded | OWNER | [OwnerPetController.uploadPhoto](../../backend/src/auth/owner-pet.controller.ts) |
| API-090<br>UC-60 | `DELETE /v1/owner/pets/{petId}/photo` | excluded | OWNER | [OwnerPetController.deletePhoto](../../backend/src/auth/owner-pet.controller.ts) |
| API-091<br>UC-61 | `GET /v1/owner/pets/{petId}/documents/{documentId}/download` | excluded | OWNER | [OwnerPetController.downloadDocument](../../backend/src/auth/owner-pet.controller.ts) |
| API-092<br>UC-61 | `DELETE /v1/owner/pets/{petId}/documents/{documentId}` | excluded | OWNER | [OwnerPetController.deleteDocument](../../backend/src/auth/owner-pet.controller.ts) |
| API-093<br>UC-60 | `PATCH /v1/owner/pets/{petId}` | excluded | OWNER | [OwnerPetController.update](../../backend/src/auth/owner-pet.controller.ts) |
| API-094<br>UC-60 | `POST /v1/owner/pets/{petId}/archive` | excluded | OWNER | [OwnerPetController.archive](../../backend/src/auth/owner-pet.controller.ts) |
| API-095<br>UC-60 | `POST /v1/owner/pets/{petId}/restore` | excluded | OWNER | [OwnerPetController.restore](../../backend/src/auth/owner-pet.controller.ts) |
| API-096<br>UC-66 | `GET /v1/emergency/clinics` | excluded | — | [EmergencyRoutingController.search](../../backend/src/emergency-routing/emergency-routing.controller.ts) |
| API-097<br>UC-66 | `POST /v1/emergency/triage-decisions` | excluded | — | [EmergencyRoutingController.decide](../../backend/src/emergency-routing/emergency-routing.controller.ts) |
| API-098<br>UC-66 | `POST /v1/emergency/route-actions` | excluded | — | [EmergencyRoutingController.recordRouteAction](../../backend/src/emergency-routing/emergency-routing.controller.ts) |
| API-099<br>UC-66 | `PUT /v1/clinic/locations/{locationId}/emergency-profile` | excluded | CLINIC_ADMIN | [EmergencyRoutingController.upsert](../../backend/src/emergency-routing/emergency-routing.controller.ts) |
| API-100<br>UC-66 | `POST /v1/admin/clinic-locations/{locationId}/emergency-profile/review` | excluded | PLATFORM_ADMIN | [EmergencyRoutingController.review](../../backend/src/emergency-routing/emergency-routing.controller.ts) |
| API-101<br>UC-63 | `POST /v1/booking-holds/{holdId}/payment-intents` | excluded | OWNER | [PaymentController.createIntent](../../backend/src/modules/payments/payment.controller.ts) |
| API-102<br>UC-63 | `POST /v1/payments/webhooks/authorized` | excluded | — | [PaymentController.paymentAuthorized](../../backend/src/modules/payments/payment.controller.ts) |
| API-103<br>UC-63 | `POST /v1/payments/webhooks/refunded` | excluded | — | [PaymentController.paymentRefunded](../../backend/src/modules/payments/payment.controller.ts) |
| API-104<br>UC-64 | `POST /v1/telemed/webhooks/livekit` | excluded | — | [LiveKitWebhookController.receive](../../backend/src/modules/telemed/livekit-webhook.controller.ts) |
| API-105<br>UC-64 | `POST /v1/telemed/intakes` | excluded | OWNER | [TelemedOwnerSessionController.createIntake](../../backend/src/modules/telemed/telemed-owner-session.controller.ts) |
| API-106<br>UC-64 | `POST /v1/telemed/intakes/{intakeId}/payment-intents` | excluded | OWNER | [TelemedOwnerSessionController.createPaymentIntent](../../backend/src/modules/telemed/telemed-owner-session.controller.ts) |
| API-107<br>UC-64 | `POST /v1/telemed/sessions/{sessionId}/cancel` | excluded | OWNER | [TelemedOwnerSessionController.cancel](../../backend/src/modules/telemed/telemed-owner-session.controller.ts) |
| API-108<br>UC-64 | `GET /v1/telemed/sessions` | excluded | OWNER | [TelemedOwnerSessionController.list](../../backend/src/modules/telemed/telemed-owner-session.controller.ts) |
| API-109<br>UC-64 | `GET /v1/telemed/sessions/{sessionId}` | excluded | OWNER | [TelemedOwnerSessionController.read](../../backend/src/modules/telemed/telemed-owner-session.controller.ts) |
| API-110<br>UC-64 | `POST /v1/telemed/sessions/{sessionId}/room-token` | excluded | OWNER | [TelemedOwnerRoomController.issueToken](../../backend/src/modules/telemed/telemed-owner-room.controller.ts) |
| API-111<br>UC-64 | `POST /v1/telemed/payments/webhooks/authorized` | excluded | — | [TelemedPaymentWebhookController.paymentAuthorized](../../backend/src/modules/telemed/telemed-payment-webhook.controller.ts) |
| API-112<br>UC-64 | `GET /v1/telemed/vet/queue` | excluded | TELEMED_VETERINARIAN | [TelemedVetWorkspaceController.queue](../../backend/src/modules/telemed/telemed-vet-workspace.controller.ts) |
| API-113<br>UC-64 | `POST /v1/telemed/vet/cases/{caseId}/assign` | excluded | TELEMED_VETERINARIAN | [TelemedVetWorkspaceController.assign](../../backend/src/modules/telemed/telemed-vet-workspace.controller.ts) |
| API-114<br>UC-64 | `POST /v1/telemed/vet/cases/{caseId}/start-session` | excluded | TELEMED_VETERINARIAN | [TelemedVetWorkspaceController.startSession](../../backend/src/modules/telemed/telemed-vet-workspace.controller.ts) |
| API-115<br>UC-64 | `POST /v1/telemed/vet/cases/{caseId}/sessions/{sessionId}/connect` | excluded | TELEMED_VETERINARIAN | [TelemedVetWorkspaceController.connectDoctor](../../backend/src/modules/telemed/telemed-vet-workspace.controller.ts) |
| API-116<br>UC-64 | `PATCH /v1/telemed/vet/cases/{caseId}/workspace` | excluded | TELEMED_VETERINARIAN | [TelemedVetWorkspaceController.updateWorkspace](../../backend/src/modules/telemed/telemed-vet-workspace.controller.ts) |
| API-117<br>UC-64 | `GET /v1/telemed/vet/cases/{caseId}/audit-trail` | excluded | TELEMED_VETERINARIAN | [TelemedVetWorkspaceController.auditTrail](../../backend/src/modules/telemed/telemed-vet-workspace.controller.ts) |
| API-118<br>UC-65 | `GET /v1/insurance/profiles` | excluded | OWNER | [InsuranceController.listProfiles](../../backend/src/modules/insurance/insurance.controller.ts) |
| API-119<br>UC-65 | `POST /v1/insurance/profiles` | excluded | OWNER | [InsuranceController.createProfile](../../backend/src/modules/insurance/insurance.controller.ts) |
| API-120<br>UC-65 | `DELETE /v1/insurance/profiles/{profileId}/consent` | excluded | OWNER | [InsuranceController.revokeProfileConsent](../../backend/src/modules/insurance/insurance.controller.ts) |
| API-121<br>UC-65 | `POST /v1/insurance/coverage-checks` | excluded | OWNER | [InsuranceController.create](../../backend/src/modules/insurance/insurance.controller.ts) |
| API-122<br>UC-65 | `GET /v1/insurance/coverage-checks/{checkId}` | excluded | OWNER | [InsuranceController.read](../../backend/src/modules/insurance/insurance.controller.ts) |
