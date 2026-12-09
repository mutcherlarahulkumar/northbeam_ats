-- silver.stage_events from the latest version of stage_events.csv.
-- Typed only. An empty from_stage (the first event of every application) becomes NULL; that is a type conversion,
-- not a data rule, so it is not logged in dq_issues. Events are ordered by event_seq downstream.
TRUNCATE silver.stage_events CASCADE;
DELETE FROM silver.dq_issues WHERE entity = 'stage_events';

INSERT INTO silver.stage_events (event_id, application_id, event_seq, from_stage, to_stage, changed_at, changed_by)
SELECT
  b.raw->>'event_id',
  b.raw->>'application_id',
  (b.raw->>'event_seq')::int,
  NULLIF(b.raw->>'from_stage', ''),
  b.raw->>'to_stage',
  (b.raw->>'changed_at')::timestamp,
  b.raw->>'changed_by'
FROM bronze.stage_events b
WHERE b._source_file = 'stage_events.csv'
  AND b._file_sha256 = (SELECT file_sha256 FROM bronze.load_log
                        WHERE source_file = 'stage_events.csv' AND status = 'succeeded'
                        ORDER BY finished_at DESC LIMIT 1);
