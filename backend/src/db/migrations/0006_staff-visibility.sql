-- Up Migration

-- Which staff members (gold.dim_user) the current user may look up in the people directory.
-- gold.dim_user has no row-level security because login reads it before anyone is signed in, so the directory
-- applies this rule instead:
--   admin           -> every user
--   everyone else   -> themselves, plus the hiring managers and recruiters of the requisitions they can see
-- It builds on gold.visible_requisition_sks(), so it can never reach further than requisition visibility does.
CREATE FUNCTION gold.visible_staff_ids()
RETURNS SETOF text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = gold, pg_temp
AS $$
  SELECT u.user_id
  FROM dim_user u
  WHERE current_user_is_admin()
     OR u.user_id = nullif(current_setting('app.user_id', true), '')
     OR EXISTS (
       SELECT 1
       FROM dim_requisition r
       WHERE r.requisition_sk IN (SELECT visible_requisition_sks())
         AND r.is_valid
         AND u.user_id IN (r.hiring_manager_id, r.recruiter_id)
     )
$$;

REVOKE ALL ON FUNCTION gold.visible_staff_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION gold.visible_staff_ids() TO northbeam_api;

-- Down Migration

DROP FUNCTION IF EXISTS gold.visible_staff_ids();
