-- silver.offers from the latest version of offers.xlsx.
-- Rules (docs/DATA_RULES.md, Offers):
--   Engineering salaries are stored x100: divide by 100 where the offer row is labelled Engineering.
--   The decision comes from status only: decided_at is cleared on open offers.
--   source_department keeps the offer row's label; the reporting department comes from the requisition in Gold.
TRUNCATE silver.offers CASCADE;
DELETE FROM silver.dq_issues WHERE entity = 'offers';

WITH src AS (
  SELECT
    b.raw->>'offer_id'                  AS offer_id,
    b.raw->>'application_id'            AS application_id,
    b.raw->>'department'                AS source_department,
    (b.raw->>'offered_at')::date        AS offered_at,
    (b.raw->>'annual_salary')::bigint   AS annual_salary_source,
    b.raw->>'currency'                  AS currency,
    b.raw->>'status'                    AS status,
    (b.raw->>'decided_at')::date        AS decided_at_source
  FROM bronze.offers b
  WHERE b._source_file = 'offers.xlsx'
    AND b._file_sha256 = (SELECT file_sha256 FROM bronze.load_log
                          WHERE source_file = 'offers.xlsx' AND status = 'succeeded'
                          ORDER BY finished_at DESC LIMIT 1)
),
cleaned AS (
  SELECT src.*,
         source_department = 'Engineering' AS salary_corrected,
         CASE WHEN source_department = 'Engineering' THEN annual_salary_source / 100
              ELSE annual_salary_source END AS annual_salary_inr,
         CASE WHEN status = 'open' THEN NULL ELSE decided_at_source END AS decided_at
  FROM src
),
loaded AS (
  INSERT INTO silver.offers (
    offer_id, application_id, source_department, offered_at, annual_salary_source,
    annual_salary_inr, salary_corrected, currency, status, decided_at
  )
  SELECT offer_id, application_id, source_department, offered_at, annual_salary_source,
         annual_salary_inr, salary_corrected, currency, status, decided_at
  FROM cleaned
)
INSERT INTO silver.dq_issues (entity, natural_key, rule, detail)
SELECT 'offers', offer_id, 'salary_x100_corrected', format('annual_salary %s -> %s', annual_salary_source, annual_salary_inr)
FROM cleaned WHERE salary_corrected
UNION ALL
SELECT 'offers', offer_id, 'decided_at_cleared_on_open', format('decided_at %s cleared on an open offer', decided_at_source)
FROM cleaned WHERE status = 'open' AND decided_at_source IS NOT NULL;
