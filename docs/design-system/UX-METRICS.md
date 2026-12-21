# Measurement contract — no fabricated baselines
No instrumentation is added without an existing explicitly authorized privacy-safe pipeline. This task defines schemas/integration gaps, not analytics success claims. No patient/owner/clinic/visit IDs, names, phones, medical text, receipt credentials or free search strings may appear in events. Use ephemeral random per-journey correlation, coarse role/platform/task/stage, version, outcome enum and bucketed duration. No cross-account/session tracking or fingerprinting.

Allowed schema: `{schemaVersion:1, event:enum, journey:ephemeralRandom, role:guest|owner|reception|vet, platform:web|native, task:enum, stage:enum, result:success|pending|unknown|denied|conflict|empty|abandoned, durationBucket?:enum, systemVersion}`. No arbitrary properties. Event boundaries may be proposed; dispatch is not completion. Cohort retention/consent/sampling authority OWNER_NOT_ASSIGNED; until approved, integration=NOT_IMPLEMENTED.

| Metric | Operational definition / numerator and denominator | Event boundaries / required context | Exclusions, gaps, acceptable method |
|---|---|---|---|
| Guest Booking Completion Rate | Authoritatively accepted guest requests / eligible started guest attempts | form.ready→server.accepted; pending counts accepted, not confirmed | Exclude test/replay/bots/duplicate logical commands; denominator consent/eligible rules open; minimized event counts |
| Time to Booking | Duration discovery start→server accepted; distribution, not invented average | journey.begin→request.accepted; task/path only | Separate unknown/offline/abandon; usability observation or approved coarse buckets |
| Step Abandonment | Eligible exits without progressing / eligible stage entries | stage.enter→next/explicit exit; timeout policy TBD | Backgrounded apps not automatically abandoned; no persistent identity |
| Search Success Rate | Searches leading to suitable clinic/availability / eligible searches | query.executed→clinic.open/slot.select; no query text | Suitability is user task criterion, not click assumption; study plus minimized sequence |
| No-Results Rate | Authoritative empty results / successful executed searches | search.result(empty|nonempty) | Exclude denied/network; bounded catalog gap labelled |
| Error Recovery Rate | Same logical task progresses after error / recoverable error tasks | error→recovered/exit | Split conflict/validation/network/unknown; no raw error text |
| Duplicate Submission Attempt Rate | Extra activation while one logical command pending / submit tasks | action.attempt→single flight | Count attempts, not duplicate created bookings; idempotency proof separate |
| Booking Status Understanding | Correct submitted/pending/confirmed explanation / comprehension tasks | moderator asks after actual state | Requires participants; automation cannot prove understanding |
| Price Understanding | Correct indicative/from/final-cost explanation / comprehension tasks | user explains before send | Requires participants and real applicable price conditions |
| Confirmation Handling Time | Queue task start→authoritative confirm/decline; distribution | queue.task.begin→command.accepted; coarse role | Staff latency vs backend latency separate; no branch/patient IDs |
| Actions per Completed Task | Intentional actions / completed operational tasks | task.begin→accepted outcome | Do not reward fewer safety checks; observation or anonymous counters |
| Operational Error Rate | Wrong/failed task outcomes / eligible operational tasks | task.result code | Clinical wrong-context is not ordinary network error; domain adjudication needed |
| Repeated Action Rate | Repeated same logical command attempts / operational tasks | attempt→logical response | De-duplicate idempotent retries; do not log keys |
| Time to Locate Appointment | Task start→correct record identified | moderator-defined target→correct identification | Requires task-controlled observation; no production record IDs |
| Recovery after Conflict | Conflict→successful authorized continuation | conflict→fresh read→accepted | Exclude revoked/irreversible unavailable tasks; compare role-specific studies |
| Time to Locate Patient/Visit | Search/open task→correct subject/context | moderator task→identity check | Observation only until minimized authorized pipeline; never emit patient IDs |
| Documentation Completion | Valid draft/publish tasks / eligible tasks | task.begin→authoritative draft/publish | Draft and publication distinct; no medical content events |
| Wrong-context Prevention | Wrong-context attempts prevented / attempted wrong-context study tasks | simulated study task→blocked/corrected | Never induce unsafe real patient actions; sandbox participants, real guards retained |
| Draft-to-Publish Friction | Actions/time/errors from draft→authorized publish | draft.ready→published or explicit exit | Necessary confirmation not counted as defect by default |
| Provenance Comprehension | Correct source/draft/published/amended explanation / tasks | participant explanation | Requires clinical participants; no Playwright research PASS |

All baselines, thresholds and success percentages: NOT_MEASURED. Data gaps include no approved cross-role analytics ingestion/schema owner, no participant study and source inventory limits. Existing operational telemetry is not authorization to emit UI/medical/identity data.
