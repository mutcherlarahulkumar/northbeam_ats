-- silver.users from the latest version of users.json in Bronze.
-- "Latest version" = the file hash of the most recent successful load. Not the latest _batch_id: a rerun with an
-- unchanged file inserts 0 rows, so its batch id owns nothing.
TRUNCATE silver.users CASCADE;
DELETE FROM silver.dq_issues WHERE entity = 'users';

INSERT INTO silver.users (user_id, name, email, role, department)
SELECT b.raw->>'user_id', b.raw->>'name', b.raw->>'email', b.raw->>'role', b.raw->>'department'
FROM bronze.users b
WHERE b._source_file = 'users.json'
  AND b._file_sha256 = (SELECT file_sha256 FROM bronze.load_log
                        WHERE source_file = 'users.json' AND status = 'succeeded'
                        ORDER BY finished_at DESC LIMIT 1);
