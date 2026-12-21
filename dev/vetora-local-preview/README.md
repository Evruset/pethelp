# Локальный стенд Vetora и Clinic Portal

Стенд использует копию данных из остановленного проекта
`vetora-clinic-v07-local`. Исходный том сохраняется. В новом проекте
`vetora-restored-preview-20261125` база `vethelp` служит неподключённым к
приложению источником. Приложение работает с `vetora_preview_live`,
где применены текущие миграции в штатном порядке. Скрипт переносит данные
из разрешённых таблиц после проверки известных локальных идентификаторов.
При повторном запуске перенос требует пустую целевую базу.

## Открыть работающий стенд

- [Vetora](http://127.0.0.1:8175/)
- [Каталог клиник Vetora](http://127.0.0.1:8175/#clinics)
- [Врачи в Vetora](http://127.0.0.1:8175/#doctors)
- [CRM — администратор основного филиала](http://127.0.0.1:3318/api/dev/local-session#profile=admin)
- [CRM — администратор второго филиала](http://127.0.0.1:3318/api/dev/local-session#profile=branch-admin)
- [CRM — регистратура](http://127.0.0.1:3318/api/dev/local-session#profile=reception)
- [CRM — ветеринар](http://127.0.0.1:3318/api/dev/local-session#profile=vet)

Администратор видит очередь, расписание, приёмы и пациентов. Врач видит
свои приёмы в разрешённой локации. В завершённых приёмах есть пять
опубликованных результатов и записей дневника с примерами назначений.
Окна в публичном каталоге и заявки поступают из того же API, что и в CRM.

Добавлены шесть вымышленных клиник с первичным приёмом и дополнительной
услугой. Окна открыты для гостевой записи в филиал без выбора врача.

| Город | Филиалы в CRM |
| --- | --- |
| Москва | [Звери и Сосны](http://127.0.0.1:3318/api/dev/local-session#profile=clinic-msk-sosny), [Клевер и Лапы](http://127.0.0.1:3318/api/dev/local-session#profile=clinic-msk-klever) |
| Санкт-Петербург | [Вербена Вет](http://127.0.0.1:3318/api/dev/local-session#profile=clinic-spb-verbena), [Лапы у Фонаря](http://127.0.0.1:3318/api/dev/local-session#profile=clinic-spb-fonar) |
| Казань | [Липа Вет](http://127.0.0.1:3318/api/dev/local-session#profile=clinic-kzn-lipa), [Лунная Лапа](http://127.0.0.1:3318/api/dev/local-session#profile=clinic-kzn-luna) |

## Механика локального запуска

Compose использует базовый `docker-compose.local.yml` и
[накладку preview](compose.yml). Backend слушает порт 3379 на loopback.
PostgreSQL и backend настроены на автоматический запуск после
перезапуска Docker Engine. Если Docker Desktop закрыт, сначала запустите
его. После ручной остановки контейнеры поднимаются командой
`docker compose -p vetora-restored-preview-20261125 -f docker-compose.local.yml -f dev/vetora-local-preview/compose.yml start postgres backend`.
Готовность каталога можно проверить запросом
`curl --fail http://127.0.0.1:8175/api/catalog`.

[restore.cjs](restore.cjs) переносит данные из локальной копии `vethelp` и
добавляет синтетическую историю в пустую `vetora_preview_live`.
Режим `--check-source` сверяет источник и завершает транзакцию без переноса.

[add-clinics.cjs](add-clinics.cjs) добавляет клиники к восстановленной
базе и открывает окна на семь ближайших дней. Повторный запуск в тот же
день сохраняет существующие окна и заявки. В новый день скрипт добавляет
недостающие окна. После запуска обновите файл профилей сотрудников.

```sh
preview_dir=/tmp/vetora-restored-preview-20261125
preview_backend=vetora-restored-preview-20261125-backend-1
docker exec "$preview_backend" node /workspace/dev/vetora-local-preview/add-clinics.cjs
preview_staff=$(mktemp "$preview_dir/staff.XXXXXX")
docker exec "$preview_backend" node /workspace/dev/vetora-local-preview/profiles.cjs staff > "$preview_staff" &&
  mv "$preview_staff" "$preview_dir/staff.json"
```

[profiles.cjs](profiles.cjs) в режиме `doctors` экспортирует привязки
врачей к филиалам, услугам и окнам. В режиме `staff` он экспортирует
профили с точными активными членствами. Файлы хранятся с правами
владельца в `/tmp/vetora-restored-preview-20261125/`.
Если macOS очистила временный каталог, перед запуском Vetora заново
сформируйте `doctors.json` через тот же контейнер и команду
`node /workspace/dev/vetora-local-preview/profiles.cjs catalog`.

Vetora принимает настройку `VETORA_LOCAL_PREVIEW_PROFILES` только при
`NODE_ENV=development` и точном локальном API
`http://127.0.0.1:3379`. Привязка к врачу использует идентификатор
реального тестового окна, а доступность и версия проверяются через
обычный API. Рабочее правило публикации профилей с согласиями сохраняется.

Clinic Portal запущен на 3318 в режиме разработки. Доступ выдаёт
существующий локальный одноразовый вход с проверкой полномочий на
backend. Коды входа и cookies остаются локальными.

## Расширенный каталог

- [57 существующих филиалов](http://127.0.0.1:8175/#clinics) в справочной
  части, включая [24 в Москве](moscow-clinics.json) во всех 12 округах
  и [33 в других субъектах РФ](regional-clinics.cjs). В карточках указаны
  адрес, общедоступный телефон, часы, когда они подтверждены, описание и
  официальный источник. У московских филиалов в данных есть координаты
  из справочника учреждения. Запись и актуальные цены уточняются в клинике.
- Десять вымышленных филиалов работают с изолированным backend и CRM.
  [add-doctors.cjs](add-doctors.cjs) добавляет 16 врачей и их окна,
  включая услуги и расписание филиала на Речной. Восемь прежних врачей
  и их привязки к слотам сохранены.
- Справочные филиалы не участвуют в API записи. Два вымышленных профиля
  на каждую справочную карточку проверяют отображение врачей. В карточках
  и галереях используются иллюстрации с подписью. Встроенный ImageGen
  создал восемь портретов и восемь видов клиник по заданию на
  фотореалистичные вымышленные образы без вывесок, текста и эмблем.
  [Список файлов](catalog-images.json), [каталог изображений](../../apps/vetora-web/src/media/).

Подготовка данных и локальной проекции после запуска backend:

```sh
preview_dir=/tmp/vetora-restored-preview-20261125
preview_backend=vetora-restored-preview-20261125-backend-1
docker exec "$preview_backend" node /workspace/dev/vetora-local-preview/add-doctors.cjs
preview_catalog=$(mktemp "$preview_dir/catalog.XXXXXX")
docker exec "$preview_backend" node /workspace/dev/vetora-local-preview/profiles.cjs catalog > "$preview_catalog" &&
  mv "$preview_catalog" "$preview_dir/doctors.json"
```

Перезапуск Vetora с `VETORA_LOCAL_PREVIEW_PROFILES=$preview_dir/doctors.json`
применяет справочные записи и новые карточки. Режим `profiles.cjs doctors`
формирует прежнюю проекцию только с врачами. Для восстановления
расширенного каталога после очистки временных файлов используйте
`profiles.cjs catalog`.

`node dev/vetora-local-preview/verify-catalog.mjs <папка-снимков>` проверяет
данные и браузерные сценарии на порту 8175. Флаг `--guest` дополнительно
подаёт синтетическую заявку и открывает очередь CRM на порту 3318.

<details>
<summary>Задание для ImageGen</summary>

Produce one clean perfectly regular 4 × 4 contact sheet of 16 square editorial stock photos for a Russian veterinary clinic directory, full-bleed tile edges, no margins or gutters, equal quadrants, geometric hard boundaries on exact quarter canvas positions. All subjects fictional, all imagery neutral believable documentary photography, pale teal and sage accents, warm daylight. Row 1 four different individual portraits of female fictional veterinarians in plain solid-color scrubs, distinct faces, shoulder-up, heads centrally framed. Row 2 four male fictional veterinarians in distinct plain scrubs, shoulder-up portrait, distinct faces, centered. Row 3 four different generic small veterinary clinic facilities, two street-side exteriors with plants and two reception desks from different plausible locations. Row 4 four different facilities, two examination rooms, one consultation office and one modern reception area. Portraits at viewer eye level, decent breathing room at crop, no persons in rows 3–4. No TEXT at all of any kind including clinic names, signage, name badges, type, watermarks, branding, symbols, stickers, graphics, frame overlays, years of experience. No visually identifying regional landmarks or real businesses. Single square output.

</details>
