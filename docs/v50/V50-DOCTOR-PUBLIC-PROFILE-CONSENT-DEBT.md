# V50 Doctor Public Profile Consent Debt

Status: `TECHNICAL_FOUNDATION_IMPLEMENTED / PRODUCTION_ROLLOUT_BLOCKED`

Production gates: approval of the policy and intake workflow, verified grants,
approval to apply the migration, and an explicit production activation decision.

## Current mitigation

- The public projection uses a strict allowlist: doctor ID, display name, normalized public title, clinic and location identity, public availability summary, and source-supported verification wording.
- Publishability requires the exact active clinic, location, staff record and veterinarian membership,
  a verified staffing identity link, and a current consent for the configured policy and allowed field set.
- The Doctor Discovery feature flag is exact-true, dependency-ordered, and default-off.
- Biography, specialty taxonomy, credentials, photo, languages, rating, reviews, private contacts, HR data, staff codes, provider identifiers, memberships, JWT subject, and internal version fields are forbidden.

The Owner Doctor Discovery feature flag remains a UI gate. Server-side publication is also
disabled by default. With no valid `PUBLIC_DOCTOR_CONSENT_POLICY_VERSION`, lists are empty
and direct profile and doctor-filtered booking options are unavailable. The technical
foundation has been verified using synthetic identities and consent decisions.

## Ownership and future source

- Data owner: Clinic/Veterinarian profile domain, with the clinic responsible for the public assignment and the veterinarian as the profile subject.
- Technical source: `clinic_schema.doctor_publication_consents` records consent for the exact
  verified identity link, staff member, publishing clinic and location. It stores the allowed
  field set, policy version, time of the consent, opaque evidence reference, and database
  operator and timestamps for grant and revocation.
- The approved intake workflow is responsible for verifying the clinician’s actual decision and
  issuing the evidence reference before an authorized database operator records it. A
  `VERIFIED_STAFFING` identity link and active veterinarian membership establish affiliation.
  They are separate from the consent evidence.
- Legal/product approval owner: VetHelp Product and Legal/Privacy jointly; backend authorization review remains required for the resulting public predicate.

## Recording and revoking consent

The forward-only migration `1719840000000_add_doctor_publication_consents.js` adds the
history and active-consent view. It starts empty. The field set
`V50_PUBLIC_DOCTOR_SUMMARY_V1` covers the public doctor ID, display name, fixed title,
clinic and location identity and address, and the public availability summary.

An authorized database operator can pass one verified command as JSON on standard
input to `npm run doctor-consent:record` from `backend/`.

| Command | Input fields |
| --- | --- |
| Grant | `kind: "grant"`, `identityLinkId`, `clinicId`, `locationId`, `policyVersion`, `evidenceRef`, `consentedAt` in UTC ISO format with milliseconds |
| Revoke | `kind: "revoke"`, `consentId`, `evidenceRef`, `reason: "WITHDRAWN"` or `"CORRECTION"` |

A grant requires the configured policy version and verified staffing association.
Evidence references are UUIDs from the approved workflow. The history does not
store the underlying document. A correction revokes the original grant. Publishing
again requires a new evidence reference and a decision dated after the revocation.
Database exclusion constraints enforce the chronology for the same doctor and
publication scope, including concurrent writes. Revocation remains available
when publication is disabled.

## Activation gate

[Draft approval package R1](./V50-DOCTOR-PUBLICATION-APPROVAL-R1.md) contains the proposed text, intake, and exact migration revision.

1. Approve the public field set, the consent text and the intake workflow through
   VetHelp Product and Legal/Privacy.
2. Approve and apply the forward-only migration in the target environment.
3. Record actual consent decisions for verified staff, then approve activation
   for the named policy version.
4. Configure `PUBLIC_DOCTOR_CONSENT_POLICY_VERSION` and apply the approved UI rollout.

For rollback, unset the publication policy version while retaining the server-side
consent gate and audit history. Rolling back to a binary that predates the server
gate requires keeping public doctor responses disabled at the deployment boundary.
