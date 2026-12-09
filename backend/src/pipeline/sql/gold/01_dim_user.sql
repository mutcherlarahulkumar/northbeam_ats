-- gold.dim_user: one row per user. Surrogate keys restart each run and follow natural-id order, so they are stable
-- for unchanged data.
TRUNCATE gold.dim_user RESTART IDENTITY CASCADE;

INSERT INTO gold.dim_user (user_id, name, email, role, department)
SELECT user_id, name, email, role, department
FROM silver.users
ORDER BY user_id;
