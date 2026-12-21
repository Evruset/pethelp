# Pilot UAT plan

Status **PENDING** · 2026-10-20. No participants, human acceptance or real clinical consultation are represented by automation. [Scenarios](PILOT-UAT-SCENARIOS.md) · [Issues](PILOT-UAT-ISSUES.md) · [Machine rehearsal](UX-EXPERIENCE-03.md).

## Objective and participants

Observe whether owners understand finding care/request status/results, receptionists safely process the right request, and veterinarians identify the right patient and distinguish draft, publication and amendments. Suggested recruitment, not executed:5–8 owners,2–3 receptionists/clinic admins,2–3 veterinarians. PO assigns moderator, clinical safety reviewer and decision owner before sessions; names are not fabricated here.

## Preconditions

- PO resolves the named Pilot decisions in the issue register. Clinic/location identity, role permissions, external authentication and any actual clinic participation must be authorized separately.
- Moderator prepares isolated synthetic Owner with owned pet, Guest receipt browser, active reception/admin/vet location memberships, service/slots and an actual eligible request. Never use a real patient's record or silently match a Guest by phone. Each run has a new task-owned database; preserve02C/03 databases and evidence.
- Browser roles use separate profiles. Moderator checks current clinic/location, server time and exact test DB/host/port before any setup writes. Do not rerun one-shot create scripts. Preview links and supported contracts are in the03report; fixture credentials remain private, not in the participant pack.
- Canonical PILOT_V1 remains active. No payments/telemedicine/emergency/provider messages, personal doctor assignment, file upload or OCR interpretation is introduced. Clinical text is explicitly test-only with no medical conclusions.
- Draft/publish tasks use a legitimately completed synthetic appointment. For the machine rehearsal the real DB clock passed a one-minute test slot's end. No deadline/time changes or early future completion were used. A participant must never be asked to pretend that an actual consultation happened.

## Session procedure

1. Explain test-only data and consent for observation. Participant can stop; do not capture credentials, phones or clinical text in recordings/notes.
2. Give one task card without showing the expected answer. Observe first; intervene only for a privacy/wrong-patient hazard. Record assistance separately.
3. Ask the card's comprehension question after the participant states the task is complete. A visible badge/click alone does not establish understanding.
4. Record task duration, deliberate actions, recovery attempts, outcome, assistance and participant wording in the blank form. Mark inaccessible/unsupported tasks BLOCKED, never successful by simulation.
5. Reconcile resulting authoritative state with the participant's understanding. File issues with severity and minimized evidence. Do not repeat a dispatched command without its supported recovery/idempotency contract.

Stop a task for wrong-patient action, unauthorized disclosure, uncertain publication or uncontrolled real data. Preserve the state and escalate to the clinical reviewer/PO. Abort/pause does not authorize reset or deleting clinical history.

## Acceptance and recording

Critical tasks: no wrong-patient writes, unauthorized exposure or false success; Owner must distinguish pending/confirmed/completed/published; receptionist must respect FIFO; clinician must understand which saved text will publish. Participants must identify source and date of a published result and preserve original versus amendment. Numerical usability targets and sample adequacy need human approval; no invented pass percentages, p95 or baselines.

Per task record: participant pseudonym/role; scenario/revision; date/browser/viewport/zoom; preconditions; start/end; success/partial/failed/blocked; assistance; actions/recovery; explanation given; clarity1–5(optional); issue ID/severity; minimized screenshot reference; moderator/clinical reviewer decision. Leave all fields blank until a real session.

Human completion/sign-off: **PENDING**. Machine NO VETO is not PO/clinical approval. Release/production/native/provider/pilot-clinic gates remain separate.
