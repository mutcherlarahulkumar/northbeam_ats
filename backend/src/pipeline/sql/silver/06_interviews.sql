-- silver.interviews from the latest version of interviews.json.
-- Rules (docs/DATA_RULES.md):
--   Interviews whose application_id is not in applications stay in Bronze only (flagged, not loaded).
--   score and outcome are kept as given: no imputation, scores on no_show/pending rows kept.
TRUNCATE silver.interviews CASCADE;
DELETE FROM silver.dq_issues WHERE entity = 'interviews';

WITH src AS (
  SELECT
    b.raw->>'interview_id'               AS interview_id,
    b.raw->>'application_id'             AS application_id,
    b.raw->>'interviewer_id'             AS interviewer_id,
    (b.raw->>'scheduled_at')::timestamp  AS scheduled_at,
    b.raw->>'type'                       AS type,
    b.raw->>'outcome'                    AS outcome,
    (b.raw->>'score')::smallint          AS score
  FROM bronze.interviews b
  WHERE b._source_file = 'interviews.json'
    AND b._file_sha256 = (SELECT file_sha256 FROM bronze.load_log
                          WHERE source_file = 'interviews.json' AND status = 'succeeded'
                          ORDER BY finished_at DESC LIMIT 1)
),
checked AS (
  SELECT src.*, EXISTS (SELECT 1 FROM silver.applications a WHERE a.application_id = src.application_id) AS has_application
  FROM src
),
loaded AS (
  INSERT INTO silver.interviews (interview_id, application_id, interviewer_id, scheduled_at, type, outcome, score)
  SELECT interview_id, application_id, interviewer_id, scheduled_at, type, outcome, score
  FROM checked WHERE has_application
)
INSERT INTO silver.dq_issues (entity, natural_key, rule, detail)
SELECT 'interviews', interview_id, 'application_missing', format('application_id %s is not in applications; not loaded', application_id)
FROM checked WHERE NOT has_application;
