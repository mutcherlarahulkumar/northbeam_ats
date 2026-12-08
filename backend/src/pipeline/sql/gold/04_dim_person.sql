-- gold.dim_person: one row per person (normalised phone). The display name is taken from the person's most recently
-- created candidate record.
TRUNCATE gold.dim_person RESTART IDENTITY CASCADE;

INSERT INTO gold.dim_person (person_key, display_name)
SELECT DISTINCT ON (person_key) person_key, full_name
FROM silver.candidates
ORDER BY person_key, created_at DESC, candidate_id DESC;
