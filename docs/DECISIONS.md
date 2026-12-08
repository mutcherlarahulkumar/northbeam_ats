# Decision log

Questions raised while building each layer, and the decision taken. Where the owner said "go with the
recommendation", the recommended option was taken and is recorded here. Data rules themselves live in
[DATA_RULES.md](DATA_RULES.md); this file records how they were implemented and why.

## Bronze

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| B1 | AGENTS.md says only `domain/` runs SQL, but the loader lives in `src/pipeline/`. | `pipeline/` may run SQL directly; AGENTS.md records the exception. | Batch jobs are not HTTP features; a domain file per batch step adds a layer with no caller but the job. |
| B2 | "Keep every value as the original string" for JSON sources. | JSON values stay as parsed (numbers stay numbers, `null` stays `null`). Only xlsx number cells become `String(n)`. | Stringifying JSON numbers would itself be a conversion. |
| B3 | Which batch is "the" load of a file? | Unique key `(_source_file, _file_sha256, _source_row)`; `_source_file` is the bare file name. | Same bytes reload as a no-op; a changed file lands in full as a new version; a different checkout path does not duplicate rows. |
| B4 | A failed load should leave a trace. | `load_log` row written as `running` before the data transaction, then marked `succeeded` or `failed`. | A rollback would otherwise erase the evidence of the failure. |
| B5 | Errors can quote source text. | Loader logs only the error name and code. | Parser messages can contain candidate names; AGENTS.md forbids logging personal data. |

## Silver

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| S1 | The task's Silver rules table was left as a placeholder. | Rules taken from DATA_RULES.md, one SQL file per table. | DATA_RULES.md is the agreed source. |
| S2 | "From the latest batch in Bronze" — latest `_batch_id`? | No: the file hash of the latest *successful* `load_log` row for that file, then all Bronze rows with that hash. | A rerun with an unchanged file inserts 0 rows, so the newest batch id owns nothing; selecting by it would empty Silver. |
| S3 | What goes in `silver.dq_issues`? | Rows a DATA_RULES rule changes, excludes or flags as a defect: `name_whitespace_fixed` 20, `duplicate_person` 82, `phone_not_10_digits` 0, `req_missing` 23, `current_stage_disagrees` 96, `application_missing` 9, `salary_x100_corrected` 111, `decided_at_cleared_on_open` 91 (432 rows). Type conversions (`''` to NULL, text to timestamp) are not logged. | Logging 1,450 empty-string conversions would bury the real issues. |
| S4 | `dq_issues.detail` content. | Describes the change (`annual_salary 260000000 -> 2600000`) but never holds a name, email or phone. `person_key` is a phone, so it is not echoed either. | Personal data stays in the tables that need it. |
| S5 | Foreign keys inside Silver. | Yes, between Silver tables, never to `silver.requisitions`. Each file uses `TRUNCATE ... CASCADE`. | A broken link fails the whole transaction loudly instead of loading bad data. Cascade is safe because every file runs in one transaction, in order, and refills what it empties. |
| S6 | Timestamp type. | `timestamp` (no zone). | DATA_RULES: source times carry no zone and are not converted. |
| S7 | Engineering salary correction key. | The offer row's label (`source_department = 'Engineering'`), 111 rows. A CHECK refuses a corrected salary not divisible by 100. | Matches DATA_RULES; keying on the requisition leaves one orphan offer at 260,000,000. The CHECK stops integer division from silently dropping digits. |
| S8 | Offer department in Silver. | Keep the label as `source_department`; Gold takes the reporting department from the requisition. | DATA_RULES: department comes from the requisition. |
| S9 | `current_stage` in Silver. | Not carried over. Read once, only to flag `current_stage_disagrees` against the last event by `event_seq`. | "Never use applications.current_stage to work out a stage." |
| S10 | Test files share one database. | `fileParallelism: false` in vitest. | The Bronze test truncates tables another file reads. |
| S11 | Where the SQL-layer runner lives. | `pipeline/transform.ts` (runs layers in one transaction), `pipeline/pipeline.ts` (`runPipeline`, used by `run.ts` and tests). | `run.ts` executes on import, so tests cannot call it. |

## Gold

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| G1 | The task's grain table was left as a placeholder. | Eight tables, grain in each `COMMENT ON TABLE`: `dim_user` (user), `dim_stage` (stage), `dim_requisition` (requisition + Unknown), `dim_person` (person = normalised phone), `dim_candidate` (candidate record), `fct_application` (application), `fct_stage_interval` (stage an application entered), `fct_offer` (offer). | Covers every control and the planned API. No `dim_date` and no interview fact: nothing reads them yet. |
| G2 | Surrogate key stability. | `TRUNCATE ... RESTART IDENTITY` and insert in natural-id order. | Unchanged data gets the same keys on every run. |
| G3 | Key naming. | Dimension keys `<entity>_sk` (`requisition_sk`, `person_sk`, ...); facts reference the requisition as `req_sk`, as the task specified. | Follows the task text. |
| G4 | Person display name when a person has several records. | Name on the most recently created candidate record. | One deterministic choice; the per-record names stay in `dim_candidate`. |
| G5 | Two events at the same instant (60 pairs). | They produce an empty interval `[t, t)`. | Half-open: it never covers a point in time and never overlaps; a CHECK keeps `valid_to >= valid_from`. |
| G6 | `hired_at`. | First Hired event by `event_seq`. | Task and DATA_RULES; never the reported stage. |
| G7 | Unknown requisition row. | `requisition_sk = -1`, `req_id = 'UNKNOWN'`, `is_valid = false`, status `unknown`, owner columns null. A CHECK ties `is_valid` to `requisition_sk <> -1`. | Only the Unknown member can be invalid. |
| G8 | Owner columns on `dim_requisition`. | Keep `hiring_manager_id` and `recruiter_id` as text user ids, indexed. | Row-level security looks requisitions up by the signed-in user's id. |

## Metrics

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| M1 | The task's function table was left as a placeholder. | Five functions in `metrics.sql`, each `(value numeric, display text)`: `unique_people()`, `applications_at_stage(p_stage, p_as_of)`, `median_time_to_hire_days(p_from, p_to)`, `total_offered_salary_inr(p_department)`, `offer_acceptance_rate()`. | One function per control figure, parameterised where the control names a stage, date or department. |
| M2 | Display rounding: half-to-even or half-up? | **Half away from zero** (Postgres `round(numeric)`), exact numeric, never float. As a result control 5 **does not tie**: 164/320 = 0.5125 displays as 51.3%, the control says 51.2. Not changed to force the number. `npm run reconcile` prints `NO` for it and exits 1; the reconciliation test pins the documented outcome. | Already decided in DATA_RULES; the task says not to change a rule to force a control. 51.2 is what half-to-even or float error gives. **Needs the owner's sign-off.** |
| M3 | "Valid requisitions only" vs unique people. | `unique_people()` counts `gold.dim_person` (560). | People reference no requisition, so the valid-requisition filter has nothing to filter (DATA_RULES, 560 decision). Every other function filters `is_valid`. |
| M4 | "At the close of a day". | Interval covers 00:00 of the next day: `valid_from < D+1 AND (valid_to IS NULL OR valid_to >= D+1)`. | Same as the query the owner supplied for Gold. |
| M5 | Median days. | `extract(day FROM hired_at - applied_at)` (whole days elapsed, floored), `percentile_cont(0.5)`; display drops a trailing `.0` (`58 days`, `58.5 days`). | DATA_RULES time-to-hire rule. |
| M6 | Salary display. | `INR 200,700,000` (thousands grouping as printed in CONTROL_TOTALS). | Matches the control's own format. |
| M7 | Where the control figures live. | `pipeline/controls.ts`, shared by `npm run reconcile` and the reconciliation test; both only call metric functions. | One list of controls; nothing recomputed in TypeScript. |
| M8 | `npm run reconcile` output. | Plain table on stdout (not the pino logger). | It is command output for a person, not a log line. |

## Auth and row-level security

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| A1 | People and candidates are visible "only if they have an application on a visible requisition" — what about admins and people who never applied? | Admins also see people/candidates with no application (`gold.current_user_is_admin()` in the two policies). Hiring managers and recruiters get exactly the specified rule. | AGENTS.md: admins see all. Without it the admin's `unique_people()` via the API is 508, not the 560 control. It widens admin only; no one else sees more. **Deviation from the task text — needs the owner's sign-off.** |
| A2 | Where does `northbeam_api` get its password? | `seed:users` sets it from `API_DATABASE_URL` (`ALTER ROLE ... PASSWORD`, quoted with the driver's `escapeLiteral`). The migration creates the role without a password. | No secret in migration history, and the API URL is the single source. |
| A3 | Roles are cluster-wide; dev and test share one server. | Migration creates the role only if missing, then pins `LOGIN NOSUPERUSER NOBYPASSRLS ...` either way. Down revokes everything in this database (`DROP OWNED BY`) and drops the role only if no other database still uses it. | Both databases can migrate up and down independently. |
| A4 | Dev and test share the role, so they share its password. | `vitest.config.ts` uses the same placeholder as `.env.example` (`change-me-api-password`). | Otherwise running the tests (which seed) would break the dev API's login to Postgres. |
| A5 | Owner role and FORCE ROW LEVEL SECURITY. | The owner must bypass RLS (superuser locally; `BYPASSRLS` in production). Documented at the top of the migration. | The pipeline rewrites Gold as the owner, and `visible_requisition_sks()` (SECURITY DEFINER) would otherwise recurse into the `dim_requisition` policy. |
| A6 | Login query outside `withUserContext`. | Allowed for login only; reads `gold.dim_user` (no RLS) and `app.user_credentials`. Recorded in AGENTS.md. | Nobody is signed in yet, so there is no user id to set. |
| A7 | Account enumeration. | Same 401 body for unknown email and wrong password, and a bcrypt comparison against a dummy hash for unknown emails. | Neither the message nor the timing reveals which emails exist. |
| A8 | Two connection pools. | `pool` (API role) is the default for every helper; `ownerPool` is passed explicitly by the pipeline, seeding and tests. | Least privilege by default; using the owner is visible in the code. |
| A9 | `DEMO_PASSWORD` in env. | Optional in the zod schema (min 8); `seed:users` fails if missing. | Only the seed script needs it; the API must start without it. |
| A10 | SECURITY DEFINER helpers' EXECUTE. | Revoked from PUBLIC, granted to `northbeam_api` only. | Functions are executable by PUBLIC by default. |
| A11 | Access tests that need the read API (list as U005, `?hiring_manager_id=U010`, REQ-1011 by id). | Database-level versions here (`auth-rls.test.ts`, as the real API role); the HTTP versions live with the read API (`api.test.ts`). | Those endpoints arrive in the read-API step. |
| A12 | Login rate limiting. | Not added. | Not requested; worth adding before any non-local deployment. |

## Read API

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| R1 | Where do the stage counts per requisition and the dashboard tiles come from? | Two new functions in `metrics.sql`: `metrics.pipeline_by_requisition()` and `metrics.summary(from, to, as_of)`, both `SECURITY INVOKER`. Handlers only wrap their rows. | Metrics are defined once; invoker rights keep row-level security in force. |
| R2 | "Current stage" for the counts and the application list. | The application's open stage interval (`valid_to IS NULL`), not `applications.current_stage`. | Data rule: stage is a history. |
| R3 | Dashboard defaults. | `from=2026-01-01`, `to=2026-06-30`, `asOf=2026-03-31` (the control-total parameters); `from > to` and invalid calendar dates are 400. | The admin dashboard then shows the reconciled figures. |
| R4 | Tile `value` type in JSON. | A JSON number (`numeric` cast to `float8` in SQL), `null` if there is no data; the UI renders `display`. | All values are small integers, INR amounts or 0.5125-style fractions, exact in a double. |
| R5 | A requisition the user may not see, by id. | 404, the same body as for an id that does not exist. | Does not confirm the requisition exists. |
| R6 | Extra query parameters (`?hiring_manager_id=`, `?req=`). | Dropped by the zod schemas; covered by tests. | The user id comes only from the JWT. |
| R7 | Paging. | `page` ≥ 1, `pageSize` 1–50 (default 25); offset computed in SQL; order `applied_at, application_id`; `total` counts all applications on the requisition. | Stable, gap-free pages; 51 and 0 are 400. |
| R8 | Candidate name shown. | `dim_candidate.full_name` (the record on that application), never phone or email; `appliedAt` as `YYYY-MM-DD HH24:MI:SS` text with no zone. | Source timestamps carry no zone; text avoids the client shifting them. |
| R9 | Unknown-requisition applications. | Not listed (`is_valid` only), and the Unknown member never appears in `/api/requisitions`. | Data rule: excluded from metrics and from requisition views. |

## Frontend

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| F1 | "Show me the page and component list before writing code." | Built without waiting, as instructed ("do recommended for everything"). Pages: `LoginPage`, `DashboardPage`, `RequisitionPage`. Components: `ProtectedRoute`, `AppHeader`, `KpiTile`, `RequisitionsTable`, `ApplicationsTable`. Each has `.tsx` / `.styles.ts` / `.hooks.tsx` / `index.ts`. | The list is here for review after the fact. |
| F2 | Which Affordmed conventions to take. | One function per endpoint named `xxxAPI`, a `useXxxAPI(request?, options?)` hook beside it, request types exported from the API file, and imports grouped external / alias / relative. Not taken: the `QueryKeys` enum (`erasableSyntaxOnly` forbids enums, and AGENTS.md puts keys in each `<resource>.api.ts`, so `as const` key objects), axios and entity classes (AGENTS.md: `apiRequest` is the only fetch, and responses are plain types), semicolons (this repo has none). | AGENTS.md wins where they conflict. |
| F3 | `KpiTile` needs no data or state, but the split asks for a hooks file. | `useKpiTile` derives `hasValue` (value is null → muted). | Keeps the requested split without an empty file. |
| F4 | Expired or revoked token mid-session. | A `QueryCache` `onError` in `providers.tsx`: on a 401 it clears the cache and navigates to `/login` (`apiRequest` has already cleared the token). 4xx errors are not retried. | Otherwise every table shows an error instead of sending the user to log in. |
| F5 | Dashboard date range. | No date picker; the page uses the API defaults (control-total dates). | Not requested; the API validates dates if one is added. |
| F6 | Next button. | Enabled while `page × pageSize < total` (both from the API), disabled while the next page loads. The page shows the API's `total`. | Paging control, not a metric; no count is computed in the browser. |
| F7 | Unknown routes. | Redirect to `/`. A requisition the API returns 404 for shows "Not found". | |
| F8 | `HomePage` and `HealthStatus`. | `HomePage` removed (`/` is the dashboard). `HealthStatus` and `health.api.ts` left in place, now unused. | Deleting existing work was not asked for. |
| F9 | Verification. | `npm run typecheck`, `npm run lint` and `npm run build` pass. A smoke test through the Vite proxy as U005 (login, own 3 requisitions, 404 on REQ-1011, scoped tiles) passed. Not checked visually in a browser. | |

## Environment

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| E1 | Port 5432 is held by another project's container (`aegle-db`, restart policy `always`). | Not stopped (not ours). Verification ran on a throwaway container `northbeam-db-verify` on port 5433, through a git-excluded `vitest.verify.config.ts`. | Committed config still targets 5432, as `docker-compose.yml` does. |
| E2 | Branching and PRs. | One branch per layer, each built on the previous (`feat/bronze-layer` → `feat/silver-layer` → ...), one PR per branch with the previous branch as base, title only. | Each PR reviews one layer. |
| E3 | Vitest failed every file with "Cannot read properties of undefined (reading 'config')" after `node_modules` changed. | Deleted `node_modules/.vitest-cache` (a rebuildable module cache); all tests ran again. | Stale cache, not a code problem. |
