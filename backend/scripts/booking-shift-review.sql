-- psql -X -v ON_ERROR_STOP=1 -v location_id=... -v shift_start=... -v shift_end=...
-- Run with a read-only reporting role and explicit timezone offsets.
BEGIN READ ONLY;
SET LOCAL statement_timeout = '5s';
WITH scope AS (
  SELECT :'location_id'::uuid AS location_id, :'shift_start'::timestamptz AS lo,
         :'shift_end'::timestamptz AS hi, statement_timestamp() AS as_of
), requests AS (
  SELECT h.id, h.created_at, h.state, h.state_changed_at, h.confirmation_sla_expires_at AS deadline,
         p.as_of, decision.decided_at, decision.declined, decision.confirmed, decision.owner_released
  FROM scope p
  JOIN clinic_schema.appointment_slots s ON s.clinic_location_id=p.location_id
  JOIN booking_schema.booking_holds h ON h.slot_id=s.id
  LEFT JOIN LATERAL (
    SELECT min(a.occurred_at) FILTER (WHERE a.actor_type='CLINIC_EMPLOYEE') AS decided_at,
           bool_or(a.action='booking.declined') AS declined,
           bool_or(a.action='booking.confirmed') AS confirmed,
           bool_or(a.action='booking.hold.released' AND a.actor_type='OWNER') AS owner_released
    FROM audit_schema.audit_log a
    WHERE a.aggregate_type='booking_hold' AND a.aggregate_id=h.id
      AND a.action IN ('booking.confirmed','booking.declined','booking.hold.released')
  ) decision ON true
  WHERE h.created_at>=p.lo AND h.created_at<p.hi
), visits AS (
  SELECT a.status, s.ends_at, p.as_of
  FROM scope p
  JOIN clinic_schema.appointment_slots s ON s.clinic_location_id=p.location_id
  JOIN booking_schema.appointments a ON a.slot_id=s.id
  WHERE s.starts_at>=p.lo AND s.starts_at<p.hi
)
SELECT count(*) AS submitted,
       count(*) FILTER (WHERE confirmed) AS confirmed_events,
       count(*) FILTER (WHERE declined) AS refused,
       count(*) FILTER (WHERE owner_released) AS owner_released,
       count(*) FILTER (WHERE state='EXPIRED') AS expired,
       count(*) FILTER (WHERE state='MANUAL_CONFIRM_PENDING' AND deadline<=as_of) AS overdue_pending,
       count(decided_at) AS staff_decisions,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM decided_at-created_at)) AS response_p50_seconds,
       percentile_cont(0.95) WITHIN GROUP (ORDER BY extract(epoch FROM decided_at-created_at)) AS response_p95_seconds,
       max(extract(epoch FROM state_changed_at-deadline)) FILTER (WHERE state='EXPIRED') AS max_expiry_lag_seconds,
       (SELECT count(*) FROM visits WHERE status='COMPLETED') AS completed,
       (SELECT count(*) FROM visits WHERE status='NO_SHOW') AS no_show,
       (SELECT count(*) FROM visits WHERE status IN ('CANCELLED','CLINIC_CANCELLED')) AS cancelled,
       (SELECT count(*) FROM visits WHERE status IN ('CONFIRMED','CLINIC_CONFIRMED') AND ends_at<=as_of) AS missing_outcome
FROM requests;
COMMIT;
