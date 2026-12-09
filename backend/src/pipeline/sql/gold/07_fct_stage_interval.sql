-- gold.fct_stage_interval: one row per stage event, as the half-open interval [valid_from, valid_to) the application
-- spent in that stage. Ordered by event_seq; valid_to is the next event's changed_at, null for the last event.
-- Two events at the same instant give an empty interval [t, t), which never covers a point in time.
TRUNCATE gold.fct_stage_interval RESTART IDENTITY CASCADE;

INSERT INTO gold.fct_stage_interval (application_sk, req_sk, stage_sk, valid_from, valid_to, entered_event_id)
SELECT
  a.application_sk,
  a.req_sk,
  s.stage_sk,
  e.changed_at,
  lead(e.changed_at) OVER (PARTITION BY e.application_id ORDER BY e.event_seq),
  e.event_id
FROM silver.stage_events e
JOIN gold.fct_application a USING (application_id)
JOIN gold.dim_stage s ON s.stage_name = e.to_stage
ORDER BY e.application_id, e.event_seq;
