-- silver.requisitions from the latest version of requisitions.json. Typed only; no rules apply.
TRUNCATE silver.requisitions CASCADE;
DELETE FROM silver.dq_issues WHERE entity = 'requisitions';

INSERT INTO silver.requisitions (
  req_id, title, department, location, hiring_manager_id, recruiter_id,
  headcount, opened_date, closed_date, status
)
SELECT
  b.raw->>'req_id',
  b.raw->>'title',
  b.raw->>'department',
  b.raw->>'location',
  b.raw->>'hiring_manager_id',
  b.raw->>'recruiter_id',
  (b.raw->>'headcount')::int,
  (b.raw->>'opened_date')::date,
  (b.raw->>'closed_date')::date,
  b.raw->>'status'
FROM bronze.requisitions b
WHERE b._source_file = 'requisitions.json'
  AND b._file_sha256 = (SELECT file_sha256 FROM bronze.load_log
                        WHERE source_file = 'requisitions.json' AND status = 'succeeded'
                        ORDER BY finished_at DESC LIMIT 1);
