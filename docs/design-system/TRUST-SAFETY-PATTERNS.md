# Trust and transaction patterns
Use the existing server state machine; presentation phases never introduce backend states.

| Phase | Evidence / wording | Next step / reversibility |
|---|---|---|
| Draft | Local selection; «Проверьте данные» | Back/change fields; no business success |
| Submitting | One in-flight command; «Отправляем заявку…» | Lock duplicate action; keep identity/context |
| Uncertain | Response absent or unparseable; «Ответ не получен. Проверьте эту же заявку» | Same key/payload; scoped readback before retry; no new request/optimistic success |
| Pending | Server PENDING_CONFIRMATION; «Заявка отправлена. Ожидаем подтверждения клиники» | Refresh authoritative status; optional registration unrelated |
| Confirmed | Server confirms; «Запись подтверждена» | Show exact time/branch; existing supported cancellation policy only |
| Rejected | Actual clinic decline; «Клиника отклонила заявку» | Choose another available time if supported; not a cancellation synonym |
| Cancelled | Actual canonical cancellation; «Запись отменена» | Explain actual consequence, no invented refund/notification |
| Expired | Actual expiry projection; «Срок ожидания истёк» | Re-query inventory; no client-clock transition |

Before consequential operation show request, submitted fields, exact subject/visit, expected effect, pending vs complete, next action and actual reversibility. Request dispatch/HTTP success is not necessarily business confirmation. Disabled/busy/unknown states must remain understandable without color.

Price: use «От» only when authoritative conditions support a lower bound; disclose known composition/additional cost conditions beside amount. Otherwise «Ориентировочная стоимость». No final-price/availability guarantee. Do not manufacture conditions missing from API.

Consequential publish: exact patient/visit + source + irreversible main-text consequence; confirmation/cancel + focus trap/return. No confirm dialog for ordinary read/navigation. Conflicts refresh with preserved safe text; avoid repeating stale commands. Permission loss removes protected content and stale actions. Guest acknowledgements explicit, no preselected optional consent, no account creation or automatic phone claim. Use existing receipt/idempotency rules from GUEST-BOOKING-CONTRACT; no Core changes here.

Prohibited: login wall in public discovery, fake scarcity/urgency, disguised ads, hidden costs, optimistic booking confirmation, misleading medical reassurance, hard-to-find cancellation, unimplemented undo/provider delivery promise.
