-- gold.fct_offer: one row per offer. salary_inr is Silver's corrected salary; the reporting department comes from the
-- requisition via req_sk. is_decided follows status; open offers have no decided_date.
TRUNCATE gold.fct_offer RESTART IDENTITY CASCADE;

INSERT INTO gold.fct_offer (offer_id, req_sk, application_sk, salary_inr, status, is_decided, offered_date, decided_date)
SELECT
  o.offer_id,
  a.req_sk,
  a.application_sk,
  o.annual_salary_inr,
  o.status,
  o.status <> 'open',
  o.offered_at,
  o.decided_at
FROM silver.offers o
JOIN gold.fct_application a USING (application_id)
ORDER BY o.offer_id;
