-- silver.candidates from the latest version of candidates.csv.
-- Rules (docs/DATA_RULES.md, Identity):
--   person_key = phone, digits only, minus a leading 91 (12 digits) or 0 (11 digits). Email never merges people.
--   full_name: whitespace runs collapsed to one space, then trimmed. Display only; not part of identity.
TRUNCATE silver.candidates CASCADE;
DELETE FROM silver.dq_issues WHERE entity = 'candidates';

WITH src AS (
  SELECT
    b.raw->>'candidate_id'                                       AS candidate_id,
    b.raw->>'full_name'                                          AS full_name_source,
    btrim(regexp_replace(b.raw->>'full_name', '\s+', ' ', 'g'))  AS full_name,
    b.raw->>'email'                                              AS email,
    b.raw->>'phone'                                              AS phone,
    regexp_replace(b.raw->>'phone', '[^0-9]', '', 'g')           AS digits,
    b.raw->>'source'                                             AS source,
    (b.raw->>'created_at')::timestamp                            AS created_at
  FROM bronze.candidates b
  WHERE b._source_file = 'candidates.csv'
    AND b._file_sha256 = (SELECT file_sha256 FROM bronze.load_log
                          WHERE source_file = 'candidates.csv' AND status = 'succeeded'
                          ORDER BY finished_at DESC LIMIT 1)
),
keyed AS (
  SELECT src.*,
         CASE
           WHEN length(digits) = 12 AND digits LIKE '91%' THEN substr(digits, 3)
           WHEN length(digits) = 11 AND digits LIKE '0%'  THEN substr(digits, 2)
           ELSE digits
         END AS person_key
  FROM src
),
counted AS (
  SELECT keyed.*, count(*) OVER (PARTITION BY person_key) AS records_for_person
  FROM keyed
),
loaded AS (
  INSERT INTO silver.candidates (candidate_id, person_key, full_name, email, phone, source, created_at)
  SELECT candidate_id, person_key, full_name, email, phone, source, created_at
  FROM counted
)
INSERT INTO silver.dq_issues (entity, natural_key, rule, detail)
SELECT 'candidates', candidate_id, 'name_whitespace_fixed', 'full_name trimmed or inner whitespace collapsed'
FROM counted WHERE full_name <> full_name_source
UNION ALL
SELECT 'candidates', candidate_id, 'duplicate_person', format('person_key shared by %s candidate records', records_for_person)
FROM counted WHERE records_for_person > 1
UNION ALL
SELECT 'candidates', candidate_id, 'phone_not_10_digits', format('phone normalises to %s digits', length(person_key))
FROM counted WHERE person_key !~ '^[0-9]{10}$';
