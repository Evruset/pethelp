# Russian content design
Use familiar concrete verbs and sentence case. Name the object when ambiguity matters. Explain what happened and a safe next step; do not display raw errors/codes/stack traces or developer vocabulary. Backend enums stay unchanged internally.

| Concept | Approved wording / pattern | Avoid |
|---|---|---|
| Guest request | «Заявка» before clinic confirmation | «Запись подтверждена» after dispatch |
| Availability | «Доступное время»; recheck before send | Guaranteed slot or invented scarcity |
| Indicative cost | «Ориентировочная стоимость» / contracted «От» + known conditions | Guaranteed final price |
| Primary action | «Отправить заявку», «Открыть приём», «Сохранить черновик» | «ОК», «Выполнить» without object |
| Pending | «Заявка отправлена. Ожидаем подтверждения клиники» | «Успех» / green confirmation |
| Unknown | «Ответ не получен. Проверьте эту же заявку» | «Ошибка» followed by a fresh duplicate submit |
| Validation | «Введите имя», «Введите номер в международном формате» | Server field code only |
| Conflict | «Данные изменились. Обновите и проверьте ещё раз» | Blame user or discard draft silently |
| Network | «Не удалось загрузить данные. Проверьте соединение и повторите» | Raw NETWORK/SQL detail |
| Access | «Не удалось подтвердить вход. Попробуйте ещё раз» / scoped unavailable | Reveal restricted medical details |
| Empty | Explain actual absence + useful supported action | Decorative zeros or fabricated records |
| Loading | «Загружаем клиники…» with matching skeleton | Fake content/estimated progress |
| Clinical | «Черновик», «Исходный результат», «Уточнение», «Со слов владельца» | Diagnosis/verification claims inferred from layout |

Glossary: clinic=organization; branch/location=actual place/timezone; request=pending command outcome; appointment=confirmed scheduled visit; patient identity is contextual, not a new entitlement; result=server-published clinical text. Guest phone is unverified. Registration invitation must make declining easy and must not promise automatic transfer of guest records.
