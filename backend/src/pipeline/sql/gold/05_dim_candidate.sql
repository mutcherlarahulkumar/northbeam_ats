-- gold.dim_candidate: one row per candidate record, linked to its person.
TRUNCATE gold.dim_candidate RESTART IDENTITY CASCADE;

INSERT INTO gold.dim_candidate (candidate_id, person_sk, full_name, email, phone, source, created_at)
SELECT c.candidate_id, p.person_sk, c.full_name, c.email, c.phone, c.source, c.created_at
FROM silver.candidates c
JOIN gold.dim_person p USING (person_key)
ORDER BY c.candidate_id;
