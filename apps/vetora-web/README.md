# Vetora Web

Публичная витрина Vetora использует интерфейс Iteration 35. Обычный запуск
читает опубликованные клиники, услуги, цены и расписание VetHelp. Заявка
поступает в общую очередь рабочей CRM. Статус до пяти сохранённых заявок
можно проверить в той же вкладке после перезагрузки.

[Контракт Vetora и CRM](../../docs/product/VETORA-CRM-BOOKING-INTEGRATION.md)

## Запуск

```sh
npm start --prefix apps/vetora-web
```

[Открыть Vetora](http://127.0.0.1:8175/). Стандартный адрес API
`http://127.0.0.1:3368`. Для другого окружения задайте
`VETORA_CATALOG_ORIGIN`, для другого порта задайте `VETORA_WEB_PORT`.
Маршрут `/catalog` сохраняет существующие прямые ссылки и глобальный поиск
услуг. Основной интерфейс ищет по загруженным филиалам и услугам.

## Проверки

```sh
npm run test:experience --prefix apps/vetora-web
npm run test:catalog --prefix apps/vetora-web
npm run test:compare --prefix apps/vetora-web
npm run test:demo --prefix apps/vetora-web
npm run verify --prefix apps/vetora-web -- /path/to/Vetora_Iteration_35_Booking_Flow.html
```

Для локальной проверки без API предусмотрен явный режим
`VETORA_DEMO_CATALOG=true` с отдельными данными и локальными записями.
Его код входа `000000`, номер `+79991234567`. Сверка с исходным HTML
запускает изолированный архивный сервер. Для обеих проверок используются
существующие сценарии Chromium.

## Данные и доступ

Рабочие окна публикуются через Clinic Portal. Доступ к профилям
специалистов подчиняется [правилам публикации](../../docs/v50/V50-DOCTOR-PUBLIC-PROFILE-CONSENT-DEBT.md).
В гостевом вебе доступны запись и её статус. Личный кабинет с отдельной
авторизацией находится в приложении Owner. Перед публичным развёртыванием
за прокси требуется согласовать обработку адреса источника для лимитов
гостевого API.
