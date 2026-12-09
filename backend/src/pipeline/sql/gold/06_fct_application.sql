-- gold.fct_application: one row per application.
--   req_sk: the requisition, or -1 (Unknown) when req_id is not in requisitions.
--   hired_at: the first Hired stage event by event_seq. applications.current_stage is never used.
TRUNCATE gold.fct_application RESTART IDENTITY CASCADE;

INSERT INTO gold.fct_application (application_id, req_sk, candidate_sk, person_sk, applied_at, hired_at)
SELECT
  a.application_id,
  coalesce(r.requisition_sk, -1),
  c.candidate_sk,
  c.person_sk,
  a.applied_at,
  (SELECT e.changed_at
   FROM silver.stage_events e
   WHERE e.application_id = a.application_id AND e.to_stage = 'Hired'
   ORDER BY e.event_seq
   LIMIT 1)
FROM silver.applications a
JOIN gold.dim_candidate c USING (candidate_id)
LEFT JOIN gold.dim_requisition r ON r.req_id = a.req_id AND r.is_valid
ORDER BY a.application_id;
