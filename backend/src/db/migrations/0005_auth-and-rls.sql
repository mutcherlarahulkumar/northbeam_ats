-- Up Migration
-- Authentication storage and row-level security for the API.
--
-- The API connects as northbeam_api: it can log in, owns nothing, cannot bypass row-level security, and can read
-- only gold, metrics and app.user_credentials. The owner role (migrations, pipeline) is unchanged.
-- Visibility: admins see every requisition (and the Unknown member); hiring managers see the requisitions they
-- manage; recruiters see the requisitions they own; with no app.user_id set, nothing.
--
-- Note: the owner role must bypass row-level security (superuser or BYPASSRLS). The pipeline rebuilds Gold as the
-- owner, and gold.visible_requisition_sks() reads dim_requisition with the owner's rights; with FORCE ROW LEVEL
-- SECURITY on dim_requisition, a non-bypassing owner would recurse into its own policy.

CREATE SCHEMA app;

CREATE TABLE app.user_credentials (
  user_id       text PRIMARY KEY,
  password_hash text NOT NULL
);
COMMENT ON TABLE app.user_credentials IS 'bcrypt hash per user, written by npm run seed:users. The user list itself is gold.dim_user.';

-- Roles are cluster-wide and shared by every database on the server (dev and test), so create it only if missing,
-- then pin its attributes either way. No password here: seed-users sets it from API_DATABASE_URL, so no secret is
-- kept in migration history.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'northbeam_api') THEN
    CREATE ROLE northbeam_api;
  END IF;
END
$$;
ALTER ROLE northbeam_api LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION;

GRANT USAGE ON SCHEMA gold, metrics, app TO northbeam_api;
GRANT SELECT ON ALL TABLES IN SCHEMA gold TO northbeam_api;
GRANT SELECT ON ALL TABLES IN SCHEMA metrics TO northbeam_api;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA metrics TO northbeam_api;
GRANT SELECT ON app.user_credentials TO northbeam_api;
-- metrics.sql (re)creates functions and metrics.catalog on every pipeline run; these cover objects created later.
ALTER DEFAULT PRIVILEGES IN SCHEMA metrics GRANT EXECUTE ON FUNCTIONS TO northbeam_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA metrics GRANT SELECT ON TABLES TO northbeam_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA gold GRANT SELECT ON TABLES TO northbeam_api;

-- Requisitions the current user may see. SECURITY DEFINER so it reads dim_user / dim_requisition with the owner's
-- rights (no policy recursion); search_path pinned so a caller cannot substitute objects.
CREATE FUNCTION gold.visible_requisition_sks()
RETURNS SETOF bigint
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = gold, pg_temp
AS $$
  WITH me AS (
    SELECT u.user_id, u.role
    FROM dim_user u
    -- missing_ok: null when never set in this session, '' once a SET LOCAL has ended; both mean nobody
    WHERE u.user_id = nullif(current_setting('app.user_id', true), '')
  )
  SELECT r.requisition_sk
  FROM dim_requisition r
  JOIN me ON true
  WHERE (me.role = 'admin' AND (r.is_valid OR r.requisition_sk = -1))
     OR (me.role = 'hiring_manager' AND r.is_valid AND r.hiring_manager_id = me.user_id)
     OR (me.role = 'recruiter' AND r.is_valid AND r.recruiter_id = me.user_id)
$$;

-- True when the current user is an admin. Admins see every person, including people who never applied.
CREATE FUNCTION gold.current_user_is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = gold, pg_temp
AS $$
  SELECT coalesce(
    (SELECT u.role = 'admin' FROM dim_user u WHERE u.user_id = nullif(current_setting('app.user_id', true), '')),
    false)
$$;

REVOKE ALL ON FUNCTION gold.visible_requisition_sks() FROM PUBLIC;
REVOKE ALL ON FUNCTION gold.current_user_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION gold.visible_requisition_sks() TO northbeam_api;
GRANT EXECUTE ON FUNCTION gold.current_user_is_admin() TO northbeam_api;

-- FORCE: the policies apply even to a non-superuser table owner. Policies are SELECT-only; there is no write path
-- for anyone the policies apply to.
ALTER TABLE gold.dim_requisition    ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_requisition    FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_candidate      ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_candidate      FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_person         ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_person         FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_application    ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_application    FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_stage_interval ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_stage_interval FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_offer          ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_offer          FORCE ROW LEVEL SECURITY;

CREATE POLICY visible_requisitions ON gold.dim_requisition FOR SELECT
  USING (requisition_sk IN (SELECT gold.visible_requisition_sks()));
CREATE POLICY visible_requisitions ON gold.fct_application FOR SELECT
  USING (req_sk IN (SELECT gold.visible_requisition_sks()));
CREATE POLICY visible_requisitions ON gold.fct_stage_interval FOR SELECT
  USING (req_sk IN (SELECT gold.visible_requisition_sks()));
CREATE POLICY visible_requisitions ON gold.fct_offer FOR SELECT
  USING (req_sk IN (SELECT gold.visible_requisition_sks()));

-- Candidates and people: visible when they have an application the user can see. The subquery reads
-- fct_application with the caller's rights, so its own policy narrows it to visible requisitions. Admins also see
-- people with no application at all.
CREATE POLICY has_visible_application ON gold.dim_candidate FOR SELECT
  USING (
    gold.current_user_is_admin()
    OR EXISTS (SELECT 1 FROM gold.fct_application a WHERE a.candidate_sk = dim_candidate.candidate_sk)
  );
CREATE POLICY has_visible_application ON gold.dim_person FOR SELECT
  USING (
    gold.current_user_is_admin()
    OR EXISTS (SELECT 1 FROM gold.fct_application a WHERE a.person_sk = dim_person.person_sk)
  );

-- Down Migration
DROP POLICY IF EXISTS has_visible_application ON gold.dim_person;
DROP POLICY IF EXISTS has_visible_application ON gold.dim_candidate;
DROP POLICY IF EXISTS visible_requisitions ON gold.fct_offer;
DROP POLICY IF EXISTS visible_requisitions ON gold.fct_stage_interval;
DROP POLICY IF EXISTS visible_requisitions ON gold.fct_application;
DROP POLICY IF EXISTS visible_requisitions ON gold.dim_requisition;

ALTER TABLE gold.fct_offer          NO FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_offer          DISABLE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_stage_interval NO FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_stage_interval DISABLE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_application    NO FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.fct_application    DISABLE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_person         NO FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_person         DISABLE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_candidate      NO FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_candidate      DISABLE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_requisition    NO FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.dim_requisition    DISABLE ROW LEVEL SECURITY;

DROP FUNCTION IF EXISTS gold.current_user_is_admin();
DROP FUNCTION IF EXISTS gold.visible_requisition_sks();

DROP TABLE IF EXISTS app.user_credentials;
DROP SCHEMA IF EXISTS app;

-- Revoke everything granted to the role in this database (default privileges included), then drop the role if no
-- other database still grants it anything (dev and test share the role).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'northbeam_api') THEN
    EXECUTE 'DROP OWNED BY northbeam_api';
    BEGIN
      EXECUTE 'DROP ROLE northbeam_api';
    EXCEPTION WHEN dependent_objects_still_exist THEN
      RAISE NOTICE 'northbeam_api still has privileges in another database; role kept';
    END;
  END IF;
END
$$;
