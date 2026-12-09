-- silver.applications from the latest version of applications.csv.
-- Rules (docs/DATA_RULES.md):
--   is_req_valid = req_id exists in silver.requisitions. Orphans still load (Gold maps them to the Unknown requisition).
--   current_stage and is_active are not carried over. current_stage is read here only to flag where it disagrees
--   with the last stage event (ordered by event_seq); it is never used to work out a stage.
TRUNCATE silver.applications CASCADE;
DELETE FROM silver.dq_issues WHERE entity = 'applications';

WITH src AS (
  SELECT
    b.raw->>'application_id'           AS application_id,
    b.raw->>'candidate_id'             AS candidate_id,
    b.raw->>'req_id'                   AS req_id,
    (b.raw->>'applied_at')::timestamp  AS applied_at,
    b.raw->>'current_stage'            AS current_stage_source
  FROM bronze.applications b
  WHERE b._source_file = 'applications.csv'
    AND b._file_sha256 = (SELECT file_sha256 FROM bronze.load_log
                          WHERE source_file = 'applications.csv' AND status = 'succeeded'
                          ORDER BY finished_at DESC LIMIT 1)
),
checked AS (
  SELECT src.*, EXISTS (SELECT 1 FROM silver.requisitions r WHERE r.req_id = src.req_id) AS is_req_valid
  FROM src
),
last_event AS (
  SELECT DISTINCT ON (e.raw->>'application_id')
         e.raw->>'application_id' AS application_id,
         e.raw->>'to_stage'       AS to_stage
  FROM bronze.stage_events e
  WHERE e._source_file = 'stage_events.csv'
    AND e._file_sha256 = (SELECT file_sha256 FROM bronze.load_log
                          WHERE source_file = 'stage_events.csv' AND status = 'succeeded'
                          ORDER BY finished_at DESC LIMIT 1)
  ORDER BY e.raw->>'application_id', (e.raw->>'event_seq')::int DESC
),
loaded AS (
  INSERT INTO silver.applications (application_id, candidate_id, req_id, is_req_valid, applied_at)
  SELECT application_id, candidate_id, req_id, is_req_valid, applied_at
  FROM checked
)
INSERT INTO silver.dq_issues (entity, natural_key, rule, detail)
SELECT 'applications', application_id, 'req_missing', format('req_id %s is not in requisitions', req_id)
FROM checked WHERE NOT is_req_valid
UNION ALL
SELECT 'applications', c.application_id, 'current_stage_disagrees',
       format('current_stage %s, last stage event %s', c.current_stage_source, l.to_stage)
FROM checked c JOIN last_event l USING (application_id)
WHERE c.current_stage_source IS DISTINCT FROM l.to_stage;
