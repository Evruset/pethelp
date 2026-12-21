# PRODUCT-UAT-01 — техническая репетиция продукта

13 октября 2026. Fresh fetch `origin/main`: `8dc349810480d253b363a262377494caecaba3a0` (PR90/91 интегрированы). Branch `agent/product-uat-01`, worktree `/Users/evrusetskiy/work/pethelp-product-uat-01`. Изменения локальные, без commit/push/PR/merge/deploy/Jira/Confluence.

## Результат и улучшения

`PRODUCT_UAT_01_TECHNICAL_REHEARSAL=PASS` в границах поддержанных браузерных сценариев и synthetic fixtures. Это не человеческая приёмка.

- Owner: публичный вход/телефон/OTP приведены к существующим Screen/Card/Field/Button: читаемые поля, полноценные кнопки, загрузка/ошибки/безопасный restart. Реальный прежний экран состоял из маленьких строк в верхнем углу; actual before/after PNG включены в галерею. Auth provider/API не менялись.
- Owner: поиск по названию услуги, счётчик совпадений и восстановление пустого поиска. В Clinic25 из19крупных карточек терапевтическая услуга находится одним запросом. Изменение поиска снимает прежний выбор; перед продолжением остаётся серверная проверка услуги/цены. Ничего не резервируется поиском.
- Ветеринар: пустой результат фильтра отличается от отсутствия разрешённых приёмов; добавлен явный сброс. Повреждённые/чужие DTO по-прежнему fail-closed.
- Три локальных входа `demo.mjs`: владелец, администратор, ветеринар. Администратор начинает с Рабочего пространства. Только stored fixture identities/current memberships, токены не выводятся/не сохраняются, новый backend/login endpoint не добавлен.
- Исправлен test harness: Schedule проверяется на фактической московской дате созданной записи; это не изменение продукта.

## Фактически продемонстрировано

| Роль/поверхность | Доказанный результат |
|---|---|
| Owner | Реальный UI local OTP stub: неверный код → повтор → вход,375/430. Synthetic fixture login через allowlisted launcher. Мои питомцы/выбор/добавление, карточка/дневник; каталог25клиник; услуги/информационные RUB-цены; доступное время; review; MANUAL pending→confirm, decline, release/cancel; AUTOMATIC отдельно |
| Clinic Admin / Reception | Workspace Home, FIFO queue, confirm/decline, appointment detail, два предложения переноса/ответы Owner, clinic cancellation с причиной, услуги/цены, staff/resource inventory и edits, weekly hours, manual windows, capacity и blackout с Owner availability readback |
| Ветеринар | Разрешённый список/поиск, контекст питомца/приёма, completion, draft/publish, Owner diary readback, выбранный shared resource, исчезновение после revoke; администратор/ресепшен/чужая клиника не получают клиническую authority |
| Пациенты |25-clinic generation: корректное пустое состояние без выдуманного согласия. Реестр→detail с настоящим h1 выполнен в отдельной заранее принятой synthetic registry fixture `product_batch01`; не заявляется consent workflow для реальной клиники |
| Cross-role | В одной Clinic25: две MANUAL записи → confirm → Owner accept/decline alternatives → veterinary complete/draft/publish → Owner selected sharing → vet read → revoke → vet no content → clinic cancel → Owner cancelled → diary published result |

Клинический текст — только `DEMO ONLY`, не медицинские наблюдения. Личный врач не назначается: права относятся к филиалу. UI показывает фактические informational prices и timezone; предупреждения stale inventory не скрыты. Полного редактируемого медицинского профиля, native UAT и реального внешнего входа нет.

## 25 клиник и сохранность данных

- Точный supplied ZIP SHA256 `83c6a71e8bd8c63c9c0ca1d2617aed5d0b2692898010da604b0ea81a48302640` проверен существующим importer verifier.
- Для каждой из25: реальный Owner catalog/location/services/price comparison,10staff,140current native DoctorShifts,1400current slots, doctor↔staff/location mapping, slot coverage by shift, capacity counters, consultation availability, Admin/Reception queue access, Vet list access, wrong-role denial и cross-clinic Admin/Vet denial. JSON: `25-clinic-coverage.json` в review package.
- Текущее14-дневное окно:3500смен/35000слотов. Всего retained3750/37500, с историческими днями.250doctors,455offers,320source owners/401source pets,620source identities; дополнительные QA питомцы/записи создавались только реальными командами в изолированных fixtures.
- Все25клиник: `MVP_V1_MANUAL`. AUTOMATIC проверен отдельно в существующей двухклиничной `product_batch01`, не приписан этим25.
- Основная БД: `synthetic_multiclinic_v4_r_4f809ec21a36`, тестовый PostgreSQL55484. Исторические260replayed bookings остались в другой `synthetic_multiclinic_v4`; новая generation не заявляется её копией. Reset/seed основной generation не выполнялся.
- Для старой supplemental `product_batch01` применена существующая additive migration171978 (73→74), без изменения migration source и удаления данных. Она необходима актуальному Schedule read. Основная synthetic generation уже имела74.
- Исходный рабочий каталог на intake имел42status entries/123dirty files, а не исторические674. Их SHA256 сохранены вне репозитория и сравниваются на выходе; историческую674-проверку этого запуска не выдумываем. Оригинальный каталог не редактировался.

## Проверки и доказательства

| Gate | Фактический результат / журнал `/tmp/product-uat-01-…` |
|---|---|
| Existing synthetic data + real API/UI verifier |17PASS; `synthetic-journey.log` |
| Tenant matrix |25/25PASS; `tenants-final.log`, packaged JSON |
| Synthetic cross-role Playwright |1полный scenario PASS; `cross-role-run3.log` |
| Supplemental manual/auto, reject/cancel, multiple pets, patient detail |1PASS; `auto-regression-final5.log` |
| Supplemental configuration lifecycle + denial + capacity/blackout |3PASS; `operations.log` |
| Owner service/availability/review |27uniquePASS (10+9+8); `owner-tests.log`, `owner-downstream.log` |
| Auth provider/API |15uniquePASS (13+2); `auth-provider-final.log`, API PASS из `auth-tests.log` |
| Vet list/authority/parser regression |7uniquePASS:5unaffected из `vet-regression.log` +2final из `vet-regression-final.log` |
| Real PostgreSQL hours atomic/idempotency/scope regression |4PASS; `backend-integration.log` |
| Actual browser OTP retry/login |2widthsPASS; `login-final.log`; local stub, external delivery NOT validated |
| Role launcher |3/3fresh browser smoke PASS, без tokens/storage artifacts |
| Responsive screenshots |52final navigation/filter views, Owner375/430 + Admin/Vet1440/768/390; no document horizontal overflow, `capture-final2.log` и `layout.json`; плюс actual clinical/OTP/before/supplemental screenshots |
| Static/build |Backend build PASS; Clinic final build (включаяTS) PASS; Owner final typecheck PASS; Expo web served actual changed UI |
| Independent review |Read-only reviewer: final PASS/no veto для поиска, filtered empty state, launcher/privacy и auth presentation |
| Archive and original files |PASS: ZIP integrity/extract/reopen,92relative links,73decodedPNG,3role anchors,localCSVexport,0script errors;123/123original dirty-file SHA256 unchanged |

Ранние harness failures не скрыты: неверный cwd, SQL reserved alias, CJS/import.meta, неоднозначные Owner/Vet selectors, неполная supplemental schema и дата Schedule, transient build/runtime overlap. Исправлен ошибочный reset-фильтр assertion в malformed DTO test, затем оба affected checks PASS. Auth regression выявил дублированный restart button в conflict UI; оставлено одно безопасное действие,13provider tests PASS. Эти попытки не суммируются как дополнительные PASS. Clinical commands/authority не менялись; зелёные неизменённые business gates не повторялись после presentation-only repairs. Full suite/OCR suites не запускались.

## Решения и оставшиеся ограничения

| Класс | Влияние / роль / воспроизводимое доказательство | Рекомендуемое действие |
|---|---|---|
| CRITICAL BEFORE HUMAN UAT | Нет оставшихся воспроизведённых P0/P1 в поддержанном synthetic browser scope. Подготовка аккаунтов/конкретных задач всё равно нужна; C5 зависит от отдельной registry fixture | Ведущему проверить launcher и сценарии, согласовать участие; не считать эту репетицию human UAT |
| IMPORTANT BEFORE FIRST PILOT | Portal header показывает сокращённые clinic/location IDs, затрудняя проверку филиала; actual admin/vet390 PNG | Дать серверно-разрешённые названия через принятый scoped contract; не подменять данными чужой роли |
| IMPORTANT BEFORE FIRST PILOT | Регистрация пациента не возникает от booking;25-clinic patient registry пуст, supplemental detail доступен лишь с явным fixture основанием | Завершить принятый consent/onboarding процесс, не выдавать тестовую ассоциацию за юридическое согласие |
| IMPORTANT BEFORE FIRST PILOT | Нативные устройства, signed build, реальный OTP/IdP, clinic training/onboarding не исполнялись | Назначить и действительно выполнить соответствующие gates отдельно |
| CAN WAIT UNTIL AFTER VALIDATION | Длинные source service names повторяют scope/price; actual Owner services375. Поиск уменьшает глубину. Workspace Schedule/ветеринарная персональная сводка NOT_CONFIGURED | Собрать реальные наблюдения о плотности/понятности; не выдумывать BI/assignment |
| REQUIRES PRODUCT/LEGAL DECISION | Персональное назначение врача и shift self-service отсутствуют по accepted boundary; actual list note и read-only shifts | Отдельный согласованный контракт, без тихого расширения MVP |
| REQUIRES PRODUCT/LEGAL DECISION | Юридическое согласие не доказано; sharing/revoke — техническая authority конкретного приёма | Проверить основания и текст с decision owner/legal до реальных данных |
| REQUIRES PRODUCT/LEGAL DECISION | Rehearsal позволяет завершить будущий synthetic visit: published screenshot показывает дату22октября при публикации13октября; текущий backend принимает команду | Уточнить допустимое время completion перед реальным пилотом; не изобретать новое временное правило в UX-пакете |

Unsupported отдельно: personal veterinarian assignment; shift editing/slot regeneration; external OTP/IdP validation; legal consent; actual-device UAT; real pilot-clinic onboarding. Не реализованы/не объявлены пройденными. Никаких recruitment, контактов клиник, реальных медицинских данных, удовлетворённости, conversion или отзывов участников не создано.

## Галерея и следующий человеческий шаг

- Офлайн: `/Users/evrusetskiy/Downloads/VetHelp-PRODUCT-UAT-01-2026-10-13/index.html`.
- Review ZIP: `/Users/evrusetskiy/Downloads/VetHelp-PRODUCT-UAT-01-2026-10-13.zip`.
- Три role walkthrough, карта переходов, actual PNG, ограничения,25-clinic JSON, launch instructions,14 task cards и пустая форма наблюдений с local CSV export. Export не отправляет данные в сеть.
- Цели набора:5–10owners,2–3clinic organizations, reception/admin/vets. Это targets, не выполненные сессии. Observation fields: independentYES/NO, time, assistance/confusion, mistakes, feedback, willingness, requested improvements.
- `HUMAN_UAT=NOT_STARTED`; `PILOT_ACCEPTANCE=NOT_GRANTED`; `OCR_FROZEN=YES`.

Root sole writer; один read-only reviewer,0parallel writers. Efficiency `INEFFICIENT`: несколько избегаемых ошибок нового harness и окружения потребовали repairs; расширение discovery остановлено, финальные проверки ограничены затронутыми поверхностями. STOP после substantial implementation/demo batch.

## Изменённые файлы

- Owner: `src/app/(public)/index.tsx`, `src/clinics/ClinicServiceScreen.tsx`, `src/clinics/ClinicServiceScreen.test.tsx` в `apps/owner-app`.
- Clinic: `components/veterinarian/VeterinarianVisitWorkspace.tsx`, `tests/e2e/veterinarian-visits.spec.ts`, `tests/product/owner-clinic.spec.ts`, `playwright.product-uat.config.ts`, `tests/product-uat/cross-role.spec.ts` в `apps/clinic-portal`.
- Demo: `dev/product-uat-01/{.gitignore,TASK.md,README.md,guide.mjs,demo.mjs,tenants.mjs,capture.mjs,login.mjs,build-gallery.mjs,verify-package.mjs}`. Generated screenshots/results ignored; public package external.
- Delivery: `docs/product/PRODUCT-UAT-01.md`, `docs/ai/current-state.md`. Всего20authored files; без изменения backend source, dependencies или migration source.
