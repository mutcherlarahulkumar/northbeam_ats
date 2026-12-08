# Decision log

Questions raised while building each layer, and the decision taken. Where the owner said "go with the
recommendation", the recommended option was taken and is recorded here. Data rules themselves live in
[DATA_RULES.md](DATA_RULES.md); this file records how they were implemented and why.

## Bronze

| # | Question | Decision | Why |
|---|---|---|---|
| B1 | AGENTS.md says only `domain/` runs SQL, but the loader lives in `src/pipeline/`. | `pipeline/` may run SQL directly; AGENTS.md records the exception. | Batch jobs are not HTTP features; a domain file per batch step adds a layer with no caller but the job. |
| B2 | "Keep every value as the original string" for JSON sources. | JSON values stay as parsed (numbers stay numbers, `null` stays `null`). Only xlsx number cells become `String(n)`. | Stringifying JSON numbers would itself be a conversion. |
| B3 | Which batch is "the" load of a file? | Unique key `(_source_file, _file_sha256, _source_row)`; `_source_file` is the bare file name. | Same bytes reload as a no-op; a changed file lands in full as a new version; a different checkout path does not duplicate rows. |
| B4 | A failed load should leave a trace. | `load_log` row written as `running` before the data transaction, then marked `succeeded` or `failed`. | A rollback would otherwise erase the evidence of the failure. |
| B5 | Errors can quote source text. | Loader logs only the error name and code. | Parser messages can contain candidate names; AGENTS.md forbids logging personal data. |

## Silver

| # | Question | Decision | Why |
|---|---|---|---|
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
|---|---|---|---|
| G1 | The task's grain table was left as a placeholder. | Eight tables, grain in each `COMMENT ON TABLE`: `dim_user` (user), `dim_stage` (stage), `dim_requisition` (requisition + Unknown), `dim_person` (person = normalised phone), `dim_candidate` (candidate record), `fct_application` (application), `fct_stage_interval` (stage an application entered), `fct_offer` (offer). | Covers every control and the planned API. No `dim_date` and no interview fact: nothing reads them yet. |
| G2 | Surrogate key stability. | `TRUNCATE ... RESTART IDENTITY` and insert in natural-id order. | Unchanged data gets the same keys on every run. |
| G3 | Key naming. | Dimension keys `<entity>_sk` (`requisition_sk`, `person_sk`, ...); facts reference the requisition as `req_sk`, as the task specified. | Follows the task text. |
| G4 | Person display name when a person has several records. | Name on the most recently created candidate record. | One deterministic choice; the per-record names stay in `dim_candidate`. |
| G5 | Two events at the same instant (60 pairs). | They produce an empty interval `[t, t)`. | Half-open: it never covers a point in time and never overlaps; a CHECK keeps `valid_to >= valid_from`. |
| G6 | `hired_at`. | First Hired event by `event_seq`. | Task and DATA_RULES; never the reported stage. |
| G7 | Unknown requisition row. | `requisition_sk = -1`, `req_id = 'UNKNOWN'`, `is_valid = false`, status `unknown`, owner columns null. A CHECK ties `is_valid` to `requisition_sk <> -1`. | Only the Unknown member can be invalid. |
| G8 | Owner columns on `dim_requisition`. | Keep `hiring_manager_id` and `recruiter_id` as text user ids, indexed. | Row-level security looks requisitions up by the signed-in user's id. |

## Environment

| # | Question | Decision | Why |
|---|---|---|---|
| E1 | Port 5432 is held by another project's container (`aegle-db`, restart policy `always`). | Not stopped (not ours). Verification ran on a throwaway container `northbeam-db-verify` on port 5433, through a git-excluded `vitest.verify.config.ts`. | Committed config still targets 5432, as `docker-compose.yml` does. |
| E2 | Branching and PRs. | One branch per layer, each built on the previous (`feat/bronze-layer` → `feat/silver-layer` → ...), one PR per branch with the previous branch as base, title only. | Each PR reviews one layer. |
