-- Metric layer. This file is the ONLY place metrics are defined.
-- It is re-applied on every pipeline run, after Gold, in the same transaction, so it must stay safe to run
-- repeatedly: CREATE OR REPLACE for functions, and metrics.catalog emptied and refilled. Never define a metric in a
-- migration, a handler or the frontend.
--
-- ROUNDING RULE (docs/DATA_RULES.md): display strings round half away from zero, on exact numeric values, never
-- float, using Postgres round(numeric, n). 51.25 displays as 51.3.
--
-- Return shape: every metric returns one row (value numeric, display text).
--   value   - the exact number: counts, INR amounts, days; percentages as a fraction (0.5125).
--   display - the formatted string the UI shows as-is.
--
-- Scope: valid requisitions only (dim_requisition.is_valid) for everything that references a requisition.
-- unique_people counts people, who reference no requisition (DATA_RULES: 560).
--
-- Every function is STABLE SECURITY INVOKER: it runs with the caller's rights, so row-level security on Gold decides
-- what each user's numbers cover.

-- Unique people in the candidate pool: distinct normalised phones over every candidate record.
CREATE OR REPLACE FUNCTION metrics.unique_people()
RETURNS TABLE (value numeric, display text)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT count(*)::numeric, to_char(count(*), 'FM999,999,999,990')
  FROM gold.dim_person
$$;

-- Applications in a stage at the close of a day: the stage interval covers 00:00 of the next day.
CREATE OR REPLACE FUNCTION metrics.applications_at_stage(p_stage text, p_as_of date)
RETURNS TABLE (value numeric, display text)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT count(*)::numeric, to_char(count(*), 'FM999,999,999,990')
  FROM gold.fct_stage_interval f
  JOIN gold.dim_stage s ON s.stage_sk = f.stage_sk
  JOIN gold.dim_requisition r ON r.requisition_sk = f.req_sk
  WHERE r.is_valid
    AND s.stage_name = p_stage
    AND f.valid_from < (p_as_of + 1)::timestamp
    AND (f.valid_to IS NULL OR f.valid_to >= (p_as_of + 1)::timestamp)
$$;

-- Median time to hire: whole days elapsed (floored) from applied_at to the first Hired event, for hires dated
-- p_from..p_to inclusive. Median is percentile_cont(0.5), so an even count averages the middle two.
CREATE OR REPLACE FUNCTION metrics.median_time_to_hire_days(p_from date, p_to date)
RETURNS TABLE (value numeric, display text)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  WITH hires AS (
    -- extract(day) of a timestamp difference is the whole days elapsed (the time part is dropped, i.e. floored)
    SELECT extract(day FROM a.hired_at - a.applied_at) AS days
    FROM gold.fct_application a
    JOIN gold.dim_requisition r ON r.requisition_sk = a.req_sk
    WHERE r.is_valid
      AND a.hired_at >= p_from::timestamp
      AND a.hired_at < (p_to + 1)::timestamp
  ),
  m AS (
    SELECT (percentile_cont(0.5) WITHIN GROUP (ORDER BY days::float8))::numeric AS v FROM hires
  )
  SELECT v, coalesce(trim_scale(round(v, 1))::text || ' days', '—') FROM m
$$;

-- Total annual offered salary in INR for a department (from the requisition), offers of any status.
CREATE OR REPLACE FUNCTION metrics.total_offered_salary_inr(p_department text)
RETURNS TABLE (value numeric, display text)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT coalesce(sum(o.salary_inr), 0)::numeric,
         'INR ' || to_char(coalesce(sum(o.salary_inr), 0), 'FM999,999,999,999,990')
  FROM gold.fct_offer o
  JOIN gold.dim_requisition r ON r.requisition_sk = o.req_sk
  WHERE r.is_valid AND r.department = p_department
$$;

-- Offer acceptance rate: accepted / (accepted + declined). Open offers have not reached a decision and are excluded.
CREATE OR REPLACE FUNCTION metrics.offer_acceptance_rate()
RETURNS TABLE (value numeric, display text)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  WITH c AS (
    SELECT count(*) FILTER (WHERE o.status = 'accepted') AS accepted,
           count(*) FILTER (WHERE o.status = 'declined') AS declined
    FROM gold.fct_offer o
    JOIN gold.dim_requisition r ON r.requisition_sk = o.req_sk
    WHERE r.is_valid
  ),
  v AS (
    SELECT trim_scale(accepted::numeric / nullif(accepted + declined, 0)) AS rate FROM c
  )
  SELECT rate, coalesce(to_char(round(rate * 100, 1), 'FM990.0') || '%', '—') FROM v
$$;

-- Applications per current stage for each visible, valid requisition (GET /api/requisitions).
-- "Current stage" = the application's open stage interval (valid_to IS NULL), never applications.current_stage.
-- Note: CREATE OR REPLACE cannot change a function's result columns; drop the function first if they change.
CREATE OR REPLACE FUNCTION metrics.pipeline_by_requisition()
RETURNS TABLE (
  req_id text, title text, department text, status text,
  applied int, screen int, interview int, offer int, hired int, rejected int, withdrawn int
)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT
    r.req_id, r.title, r.department, r.status,
    count(*) FILTER (WHERE s.stage_name = 'Applied')::int,
    count(*) FILTER (WHERE s.stage_name = 'Screen')::int,
    count(*) FILTER (WHERE s.stage_name = 'Interview')::int,
    count(*) FILTER (WHERE s.stage_name = 'Offer')::int,
    count(*) FILTER (WHERE s.stage_name = 'Hired')::int,
    count(*) FILTER (WHERE s.stage_name = 'Rejected')::int,
    count(*) FILTER (WHERE s.stage_name = 'Withdrawn')::int
  FROM gold.dim_requisition r
  LEFT JOIN gold.fct_stage_interval i ON i.req_sk = r.requisition_sk AND i.valid_to IS NULL
  LEFT JOIN gold.dim_stage s ON s.stage_sk = i.stage_sk
  WHERE r.is_valid
  GROUP BY r.requisition_sk, r.req_id, r.title, r.department, r.status
  ORDER BY r.req_id
$$;

-- The dashboard tiles (GET /api/metrics/summary): one row per tile, in display order, each from a metric function
-- above. Labels live here, next to the definitions they describe.
CREATE OR REPLACE FUNCTION metrics.summary(p_from date, p_to date, p_as_of date)
RETURNS TABLE (key text, label text, value numeric, display text)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT t.key, t.label, t.value, t.display
  FROM (
    SELECT 1 AS ord, 'unique_people' AS key, 'Unique people in pool' AS label, m.value, m.display
    FROM metrics.unique_people() m
    UNION ALL
    SELECT 2, 'applications_at_offer', 'At Offer, close of ' || to_char(p_as_of, 'YYYY-MM-DD'), m.value, m.display
    FROM metrics.applications_at_stage('Offer', p_as_of) m
    UNION ALL
    SELECT 3, 'median_time_to_hire_days',
           'Median time to hire, ' || to_char(p_from, 'YYYY-MM-DD') || ' to ' || to_char(p_to, 'YYYY-MM-DD'),
           m.value, m.display
    FROM metrics.median_time_to_hire_days(p_from, p_to) m
    UNION ALL
    SELECT 4, 'engineering_offered_salary_inr', 'Engineering salary offered', m.value, m.display
    FROM metrics.total_offered_salary_inr('Engineering') m
    UNION ALL
    SELECT 5, 'offer_acceptance_rate', 'Offer acceptance rate', m.value, m.display
    FROM metrics.offer_acceptance_rate() m
  ) t
  ORDER BY t.ord
$$;

-- What each metric is, for GET /api/metrics. Emptied and refilled on every run.
CREATE TABLE IF NOT EXISTS metrics.catalog (
  name        text PRIMARY KEY,
  description text NOT NULL,
  unit        text NOT NULL,
  function    text NOT NULL
);

TRUNCATE metrics.catalog;

INSERT INTO metrics.catalog (name, description, unit, function) VALUES
  ('unique_people',
   'Distinct people in the candidate pool, identified by normalised phone, across every candidate record.',
   'people', 'metrics.unique_people()'),
  ('applications_at_stage',
   'Applications on valid requisitions whose stage at the close of the given day was the given stage.',
   'applications', 'metrics.applications_at_stage(p_stage text, p_as_of date)'),
  ('median_time_to_hire_days',
   'Median whole days from application to first Hired event, for hires dated in the given range, on valid requisitions.',
   'days', 'metrics.median_time_to_hire_days(p_from date, p_to date)'),
  ('total_offered_salary_inr',
   'Total annual salary offered (any status) on valid requisitions of the given department, in INR.',
   'INR', 'metrics.total_offered_salary_inr(p_department text)'),
  ('offer_acceptance_rate',
   'Accepted offers as a fraction of offers that reached a decision (accepted or declined), on valid requisitions.',
   'fraction', 'metrics.offer_acceptance_rate()'),
  ('pipeline_by_requisition',
   'Applications per current stage for each valid requisition the user can see.',
   'applications', 'metrics.pipeline_by_requisition()');
