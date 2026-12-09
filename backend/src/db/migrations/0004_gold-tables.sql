-- Up Migration
-- Gold: star schema over Silver. Surrogate keys are identity columns named <entity>_sk; natural ids stay alongside.
-- Requisition foreign keys in facts are named req_sk and point at dim_requisition.requisition_sk.

CREATE TABLE gold.dim_user (
  user_sk    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    text NOT NULL UNIQUE,
  name       text NOT NULL,
  email      text NOT NULL,
  role       text NOT NULL CHECK (role IN ('recruiter', 'hiring_manager', 'admin')),
  department text
);
COMMENT ON TABLE gold.dim_user IS 'One row per ATS user (recruiter, hiring manager or admin).';

CREATE TABLE gold.dim_stage (
  stage_sk    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  stage_name  text NOT NULL UNIQUE
              CHECK (stage_name IN ('Applied', 'Screen', 'Interview', 'Offer', 'Hired', 'Rejected', 'Withdrawn')),
  stage_order int NOT NULL UNIQUE,
  is_terminal boolean NOT NULL
);
COMMENT ON TABLE gold.dim_stage IS 'One row per pipeline stage, in pipeline order.';

CREATE TABLE gold.dim_requisition (
  requisition_sk    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  req_id            text NOT NULL UNIQUE,
  title             text NOT NULL,
  department        text NOT NULL,
  location          text NOT NULL,
  hiring_manager_id text,
  recruiter_id      text,
  headcount         int,
  opened_date       date,
  closed_date       date,
  status            text NOT NULL,
  is_valid          boolean NOT NULL,
  CHECK (is_valid = (requisition_sk <> -1))
);
CREATE INDEX ON gold.dim_requisition (hiring_manager_id);
CREATE INDEX ON gold.dim_requisition (recruiter_id);
COMMENT ON TABLE gold.dim_requisition IS 'One row per requisition in requisitions.json, plus the Unknown member (requisition_sk -1) for applications whose req_id is not there.';

CREATE TABLE gold.dim_person (
  person_sk    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  person_key   text NOT NULL UNIQUE,
  display_name text NOT NULL
);
COMMENT ON TABLE gold.dim_person IS 'One row per person, identified by normalised phone; a person may have several candidate records.';

CREATE TABLE gold.dim_candidate (
  candidate_sk bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  candidate_id text NOT NULL UNIQUE,
  person_sk    bigint NOT NULL REFERENCES gold.dim_person (person_sk),
  full_name    text NOT NULL,
  email        text NOT NULL,
  phone        text NOT NULL,
  source       text NOT NULL,
  created_at   timestamp NOT NULL
);
CREATE INDEX ON gold.dim_candidate (person_sk);
COMMENT ON TABLE gold.dim_candidate IS 'One row per candidate record as entered in the ATS.';

CREATE TABLE gold.fct_application (
  application_sk bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id text NOT NULL UNIQUE,
  req_sk         bigint NOT NULL REFERENCES gold.dim_requisition (requisition_sk),
  candidate_sk   bigint NOT NULL REFERENCES gold.dim_candidate (candidate_sk),
  person_sk      bigint NOT NULL REFERENCES gold.dim_person (person_sk),
  applied_at     timestamp NOT NULL,
  hired_at       timestamp,
  CHECK (hired_at IS NULL OR hired_at >= applied_at)
);
CREATE INDEX ON gold.fct_application (req_sk);
CREATE INDEX ON gold.fct_application (candidate_sk);
CREATE INDEX ON gold.fct_application (person_sk);
COMMENT ON TABLE gold.fct_application IS 'One row per application; hired_at is the first Hired stage event, never a reported stage.';

CREATE TABLE gold.fct_stage_interval (
  stage_interval_sk bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_sk    bigint NOT NULL REFERENCES gold.fct_application (application_sk),
  req_sk            bigint NOT NULL REFERENCES gold.dim_requisition (requisition_sk),
  stage_sk          bigint NOT NULL REFERENCES gold.dim_stage (stage_sk),
  valid_from        timestamp NOT NULL,
  valid_to          timestamp,
  entered_event_id  text NOT NULL UNIQUE,
  CHECK (valid_to IS NULL OR valid_to >= valid_from)
);
CREATE INDEX ON gold.fct_stage_interval (application_sk);
CREATE INDEX ON gold.fct_stage_interval (req_sk);
CREATE INDEX ON gold.fct_stage_interval (stage_sk, valid_from, valid_to);
COMMENT ON TABLE gold.fct_stage_interval IS 'One row per stage an application entered: the half-open interval [valid_from, valid_to) it spent there; valid_to is null for its current stage.';

CREATE TABLE gold.fct_offer (
  offer_sk       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  offer_id       text NOT NULL UNIQUE,
  req_sk         bigint NOT NULL REFERENCES gold.dim_requisition (requisition_sk),
  application_sk bigint NOT NULL UNIQUE REFERENCES gold.fct_application (application_sk),
  salary_inr     bigint NOT NULL,
  status         text NOT NULL CHECK (status IN ('accepted', 'declined', 'open')),
  is_decided     boolean NOT NULL,
  offered_date   date NOT NULL,
  decided_date   date,
  CHECK (is_decided = (status <> 'open')),
  CHECK (is_decided OR decided_date IS NULL)
);
CREATE INDEX ON gold.fct_offer (req_sk);
COMMENT ON TABLE gold.fct_offer IS 'One row per offer extended, with the salary in INR; department comes from the requisition.';

-- Down Migration
DROP TABLE IF EXISTS
  gold.fct_offer,
  gold.fct_stage_interval,
  gold.fct_application,
  gold.dim_candidate,
  gold.dim_person,
  gold.dim_requisition,
  gold.dim_stage,
  gold.dim_user;
