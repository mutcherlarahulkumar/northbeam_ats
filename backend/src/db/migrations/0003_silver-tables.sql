-- Up Migration
-- Silver: Bronze rows cleaned and typed, following docs/DATA_RULES.md.
-- Source timestamps carry no zone and are kept as local business time, so they are `timestamp`, not `timestamptz`.
-- No foreign keys point at silver.requisitions: applications on missing requisitions must still load.

CREATE TABLE silver.users (
  user_id    text PRIMARY KEY,
  name       text NOT NULL,
  email      text NOT NULL,
  role       text NOT NULL CHECK (role IN ('recruiter', 'hiring_manager', 'admin')),
  department text
);

CREATE TABLE silver.requisitions (
  req_id            text PRIMARY KEY,
  title             text NOT NULL,
  department        text NOT NULL,
  location          text NOT NULL,
  hiring_manager_id text NOT NULL REFERENCES silver.users (user_id),
  recruiter_id      text NOT NULL REFERENCES silver.users (user_id),
  headcount         int  NOT NULL CHECK (headcount > 0),
  opened_date       date NOT NULL,
  closed_date       date,
  status            text NOT NULL CHECK (status IN ('open', 'closed'))
);

CREATE TABLE silver.candidates (
  candidate_id text PRIMARY KEY,
  person_key   text NOT NULL,
  full_name    text NOT NULL,
  email        text NOT NULL,
  phone        text NOT NULL,
  source       text NOT NULL,
  created_at   timestamp NOT NULL
);
CREATE INDEX ON silver.candidates (person_key);
COMMENT ON COLUMN silver.candidates.person_key IS 'Normalised phone. One person can have several candidate records.';

CREATE TABLE silver.applications (
  application_id text PRIMARY KEY,
  candidate_id   text NOT NULL REFERENCES silver.candidates (candidate_id),
  req_id         text NOT NULL,
  is_req_valid   boolean NOT NULL,
  applied_at     timestamp NOT NULL
);
CREATE INDEX ON silver.applications (candidate_id);
CREATE INDEX ON silver.applications (req_id);
COMMENT ON TABLE silver.applications IS 'current_stage and is_active are deliberately not carried over: stage comes from stage_events.';

CREATE TABLE silver.stage_events (
  event_id       text PRIMARY KEY,
  application_id text NOT NULL REFERENCES silver.applications (application_id),
  event_seq      int  NOT NULL UNIQUE,
  from_stage     text CHECK (from_stage IN ('Applied', 'Screen', 'Interview', 'Offer', 'Hired', 'Rejected', 'Withdrawn')),
  to_stage       text NOT NULL CHECK (to_stage IN ('Applied', 'Screen', 'Interview', 'Offer', 'Hired', 'Rejected', 'Withdrawn')),
  changed_at     timestamp NOT NULL,
  changed_by     text NOT NULL REFERENCES silver.users (user_id)
);
CREATE INDEX ON silver.stage_events (application_id, event_seq);

CREATE TABLE silver.interviews (
  interview_id   text PRIMARY KEY,
  application_id text NOT NULL REFERENCES silver.applications (application_id),
  interviewer_id text NOT NULL REFERENCES silver.users (user_id),
  scheduled_at   timestamp NOT NULL,
  type           text NOT NULL,
  outcome        text NOT NULL CHECK (outcome IN ('pass', 'fail', 'no_show', 'pending')),
  score          smallint CHECK (score BETWEEN 1 AND 5)
);
CREATE INDEX ON silver.interviews (application_id);

CREATE TABLE silver.offers (
  offer_id             text PRIMARY KEY,
  application_id       text NOT NULL UNIQUE REFERENCES silver.applications (application_id),
  source_department    text NOT NULL,
  offered_at           date NOT NULL,
  annual_salary_source bigint NOT NULL,
  annual_salary_inr    bigint NOT NULL,
  salary_corrected     boolean NOT NULL,
  currency             text NOT NULL CHECK (currency = 'INR'),
  status               text NOT NULL CHECK (status IN ('accepted', 'declined', 'open')),
  decided_at           date,
  CHECK (status <> 'open' OR decided_at IS NULL),
  -- the x100 correction divides by 100; refuse to load a salary that would lose digits doing so
  CHECK (NOT salary_corrected OR annual_salary_source % 100 = 0)
);
COMMENT ON COLUMN silver.offers.source_department IS 'The offer row''s own label. Reporting department comes from the requisition (Gold).';

CREATE TABLE silver.dq_issues (
  entity      text NOT NULL,
  natural_key text NOT NULL,
  rule        text NOT NULL,
  detail      text,
  PRIMARY KEY (entity, natural_key, rule)
);
COMMENT ON TABLE silver.dq_issues IS 'One row per source row a data rule changed, excluded or flagged. detail never holds names, emails or phones.';

-- Down Migration
DROP TABLE IF EXISTS
  silver.dq_issues,
  silver.offers,
  silver.interviews,
  silver.stage_events,
  silver.applications,
  silver.candidates,
  silver.requisitions,
  silver.users;
