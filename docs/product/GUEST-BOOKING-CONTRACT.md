# Guest booking contract — OWNER-VISUAL-POLISH-01

Revision:2026-10-18. Implemented; machine verification is bounded to the new disposable PostgreSQL/Expo environment. Product/legal/Pilot acceptance is not inferred.

## Authority and bounded supersession

Explicit PO decision2026-10-18 removes authentication, OTP, account and normal-owned-pet prerequisites for public discovery and guest requests, and authorizes the necessary additive guest API/model. Fresh read-only reconciliation: [Scope Freeze131074](https://privaterelay-team-pgs9i0ba.atlassian.net/wiki/spaces/PetHelp/pages/131074), current version4, modified2026-08-10T19:15:28.713Z (body “MVP Scope Freeze v2”); [Decision & Acceptance Model2686977](https://privaterelay-team-pgs9i0ba.atlassian.net/wiki/spaces/PetHelp/pages/2686977), version1, modified2026-08-10T19:13:58.945Z. Its §§1–3 permit the PO/Acting TL named decision; §12 permits bounded supersession. The prior login→pet sequence is superseded only for this scenario. These pages have not been remotely edited. This decision does not approve implementation, QA, visual acceptance or Go-Live.

Existing authenticated `POST /v1/booking-holds` and owned-pet authorization remain intact. Private pets/history/medical/sharing still require the existing Owner session/entitlement. No phone/name-based linking or verified claim is implemented. Payments, MIS requirements, telemedicine and notification-provider capabilities remain outside scope.

## Public projection and navigation

Anonymous Home supports clinic-first and service-first journeys; selected intent/clinic/service/slot and in-memory contact draft survive back navigation and optional login cancellation. Guest Home does not invent personalized pets/history. Authenticated `/explore` offers the same public projection and returns to the private cabinet.

New anonymous reads delegate to existing inventory/projection queries:

- `GET /v1/public/clinic-catalog`
- `GET /v1/public/clinic-catalog/:clinicId/locations/:locationId`
- `GET /v1/public/clinic-catalog/:clinicId/locations/:locationId/services/:serviceId/availability`

Only active public clinic/location/service identity/address/contact, informational prices/species and future open slots/versions/server time/timezone are projected. No submitted guest contact, patient, staff permission or private medical fields. Current catalog is bounded to50 locations; availability uses the existing14-day/50-slot projection. Client search/service discovery operate on that bounded inventory; global pagination/ranking is not claimed. Unlike the existing Owner catalog, public discovery includes active clinics with no current slot, with honest empty availability. Existing protected Owner routes/guards remain.

## Guest protocol

| Endpoint | Authority / behavior |
|---|---|
| `POST /v1/guest/booking-contexts` | Exact public clinic/location/service;256-bit `gbr_` capability; SHA256 hash stored, never raw token; server UUID idempotency key;15-minute pre-submit lifetime; no user/pet creation. |
| `POST /v1/guest/booking-holds` | `X-Guest-Receipt`, UUID `Idempotency-Key`, optional UUID correlation. Required name/phone/pet name/species, exact scoped slot/version, two explicit acknowledgements and `GUEST_BOOKING_V1`. Minimum context age1second. Same canonical Core transaction, not a second engine. Successful access lifetime30days. |
| `GET /v1/guest/booking-status` | Capability header only; no phone/holdId lookup. Scoped current status, visit/public facts, server time and receipt expiry. No submitted contact/name. Submitted/confirmed/rejected/cancelled/expired/unknown remain distinct. `notificationDelivered:false`. |
| `POST /v1/guest/receipt/revoke` | Revokes receipt access only; does not cancel/delete the booking.204. |

All guest responses use `Cache-Control:no-store`. Receipt secrets never enter URLs, diagnostic output, audit/outbox payloads or Owner namespace. Web stores access in sessionStorage; native uses existing SecureStore. At most5 local receipts; only unused NOT_SENT bootstrap records can be pruned automatically. Uncertain/submitted access is not silently evicted. Contact draft/payload stays in component memory, not receipt storage. Browser/tab loss can lose sessionStorage access; there is no unverified phone recovery.

## Canonical subject and state

Applied only in disposable databases: additive171979 creates guest contexts and `OWNER|GUEST` discrimination on the existing holds/appointments. OWNER requires real owner/pet and null guest context; GUEST requires null owner/pet and real guest context. No fake identity or normal pet. Forward171980 binds appointment `(hold_id,subject_kind)` to its canonical hold and retains guest-context integrity. Applied migrations were not rewritten; rollback refuses to erase guest data.

Core locks/revalidates exact receipt context before idempotent replay, then uses the existing slot/version/capacity/policy/manual FIFO/server-clock/idempotency/audit/outbox transaction. Contact update rolls back on failed capacity/command. One hold/context. Guest/Owner compete on one inventory and one global clinic FIFO. AUTO and MANUAL confirmed events explicitly identify guest context without PII; Owner payloads remain compatible. Clinic queue/registry/detail expose submitted unverified contact only after existing exact employee authority; guest pet has null normal-pet ID, Owner contact remains null. No patient association or clinical consent is manufactured.

Normal clinic confirmation/rejection/cancellation remains supported. Guest alternative proposals and clinical-result completion require unsupported owned/verified entitlement and now fail explicitly after current authority checks; UI does not advertise them. Alternative idempotent replay rechecks current source scope and guest discrimination before returning success. No rule concerning completion of a future Owner visit changed.

## Abuse controls and trade-offs

Shared PostgreSQL limits use a fixed server-owned limiter namespace and domain-separated HMAC of direct socket IP. Arbitrary client clinic/location IDs do not allocate unlimited quota scopes. Limits:5 bootstrap/minute20/hour;120 global source calls/minute including invalid receipt reads;10 submits/minute/receipt and30/hour/source/scope;60 reads/minute/receipt. An advisory transaction lock caps outstanding unexpired pending guest holds to3 per source across scopes. DTO whitelisting/size/UUID/phone/species/acknowledgement validation, empty honeypot, minimum-age and single-context/idempotency protection supplement quotas. No registration/OTP workaround, paid CAPTCHA or provider introduced.

Technical trade-offs: shared-IP users can share quotas. Behind a reverse proxy, direct-peer addressing must be explicitly reconciled with a trusted-client-IP policy before public rollout; arbitrary forwarded headers are deliberately not trusted. This is bounded Pilot protection, not an assertion of absolute bot resistance.

Hourly worker at minute17 redacts contact/pet snapshot and replaces expired receipt/source hashes after BOTH receipt expiry and slot older30days, preserving booking/audit facts. It deletes abandoned empty contexts older expiry+1day. Each operation is bounded100 rows/run and workers-enabled dependent. Actual redaction/empty-context cleanup was exercised against isolated PG with worker configuration enabled only in the focused test; no production execution or unconditional purge SLA is claimed. Guest acknowledgement is contact-processing for this request, not Owner medical/patient-sharing consent or legal certification.

## Verification / evidence boundaries

See [delivery report](OWNER-VISUAL-POLISH-01.md), [source/actual gallery](evidence/OWNER-VISUAL-POLISH-01/index.html), [HTTP outcomes](evidence/OWNER-VISUAL-POLISH-01/http-outcomes.json), [browser checks](evidence/OWNER-VISUAL-POLISH-01/browser-results.json). Guest create/pending/confirm/reject/cancel, lost-response readback, no duplicate capacity, mixed FIFO, actual no-store/Owner401/no enumeration, revocation, unverified staff contact, no Owner-history auto-link, quotas and retention use TEST_ISOLATED_BACKEND_VERIFIED evidence. Controlled failure rendering is UI_ONLY. Genuine retained published diary/result rendering is HISTORICAL_REPLAY, acquired through PostgreSQL-enforced read-only SELECT projections. It does not prove live Owner entitlement. No new guest/booking/auth command ran against the retained QA database. No LIVE_BACKEND_VERIFIED/Pilot/provider/human sign-off is claimed.
