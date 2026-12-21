# Clinical information presentation
No UI medical decisions, diagnosis inference, triage, entitlement or clinical state promotion.

| Origin/status | Required presentation | Forbidden interpretation |
|---|---|---|
| Owner reported | «Со слов владельца» where source is provided; original time/context | Symptoms promoted to diagnosis |
| OCR/extracted | «Распознано автоматически; требует проверки» when extraction is actually present | Parsed text shown as verified medical truth |
| Clinical draft | «Черновик», author/time if available; not visible to Owner until existing server publication | Cosmetic published badge for an unpublished draft |
| Published result | «Опубликовано», original source/publication time and context | Missing doctor name invented; publication treated as current prognosis |
| Amendment | Distinct «Уточнение» with time/author where available; preserve original result | Silently replace original conclusion |
| Historical result | Original occurrence/publication date and timezone; source retained | Old result presented as current health fact |
| Missing/unverified | «Не указано» / «Данные недоступны» or omission appropriate to task | Substitute reassuring invented facts |
| Consent restricted | Existing server-authorized scope only; safe denial | Reveal withheld content in an error or authorize via styling |

Every fact should identify source, author/system when available, observation/publication time, draft/published/amended status and unavailable origin fields. Presentation cannot invent absent provenance. Keep appointment patient/branch/time visible beside edit/publish; focus moves into existing consequential confirmation and returns on cancel. The existing source/result/amendment components and SharedMedicalSection preserve readback/access contracts. Medical-content snippets and patient/visit IDs never enter design analytics. Clinical terminology changes require domain review, currently OWNER_NOT_ASSIGNED; no research/clinical approval claimed.
