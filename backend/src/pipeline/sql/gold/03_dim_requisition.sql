-- gold.dim_requisition: every requisition, plus the Unknown member (-1) that applications on a missing req_id use.
TRUNCATE gold.dim_requisition RESTART IDENTITY CASCADE;

INSERT INTO gold.dim_requisition (requisition_sk, req_id, title, department, location, status, is_valid)
OVERRIDING SYSTEM VALUE
VALUES (-1, 'UNKNOWN', 'Unknown requisition', 'Unknown', 'Unknown', 'unknown', false);

INSERT INTO gold.dim_requisition (
  req_id, title, department, location, hiring_manager_id, recruiter_id,
  headcount, opened_date, closed_date, status, is_valid
)
SELECT req_id, title, department, location, hiring_manager_id, recruiter_id,
       headcount, opened_date, closed_date, status, true
FROM silver.requisitions
ORDER BY req_id;
