-- Up Migration
-- Bronze: every source row as landed, one jsonb value per row, plus where it came from.
-- Rerunning a load with the same file bytes is a no-op thanks to the unique key on each table.

CREATE TABLE bronze.load_log (
  batch_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_file   text NOT NULL,
  file_sha256   text NOT NULL,
  rows_read     int,
  rows_inserted int,
  started_at    timestamptz NOT NULL DEFAULT now(),
  finished_at   timestamptz,
  status        text NOT NULL CHECK (status IN ('running', 'succeeded', 'failed'))
);

-- The _ columns are NOT NULL because NULLs never conflict in a unique key, which would let reruns duplicate rows.
CREATE TABLE bronze.candidates (
  id           bigserial PRIMARY KEY,
  raw          jsonb NOT NULL,
  _source_file text NOT NULL,
  _source_row  int NOT NULL,
  _file_sha256 text NOT NULL,
  _batch_id    uuid NOT NULL REFERENCES bronze.load_log (batch_id),
  _loaded_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (_source_file, _file_sha256, _source_row)
);

CREATE TABLE bronze.applications (
  id           bigserial PRIMARY KEY,
  raw          jsonb NOT NULL,
  _source_file text NOT NULL,
  _source_row  int NOT NULL,
  _file_sha256 text NOT NULL,
  _batch_id    uuid NOT NULL REFERENCES bronze.load_log (batch_id),
  _loaded_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (_source_file, _file_sha256, _source_row)
);

CREATE TABLE bronze.stage_events (
  id           bigserial PRIMARY KEY,
  raw          jsonb NOT NULL,
  _source_file text NOT NULL,
  _source_row  int NOT NULL,
  _file_sha256 text NOT NULL,
  _batch_id    uuid NOT NULL REFERENCES bronze.load_log (batch_id),
  _loaded_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (_source_file, _file_sha256, _source_row)
);

CREATE TABLE bronze.requisitions (
  id           bigserial PRIMARY KEY,
  raw          jsonb NOT NULL,
  _source_file text NOT NULL,
  _source_row  int NOT NULL,
  _file_sha256 text NOT NULL,
  _batch_id    uuid NOT NULL REFERENCES bronze.load_log (batch_id),
  _loaded_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (_source_file, _file_sha256, _source_row)
);

CREATE TABLE bronze.users (
  id           bigserial PRIMARY KEY,
  raw          jsonb NOT NULL,
  _source_file text NOT NULL,
  _source_row  int NOT NULL,
  _file_sha256 text NOT NULL,
  _batch_id    uuid NOT NULL REFERENCES bronze.load_log (batch_id),
  _loaded_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (_source_file, _file_sha256, _source_row)
);

CREATE TABLE bronze.interviews (
  id           bigserial PRIMARY KEY,
  raw          jsonb NOT NULL,
  _source_file text NOT NULL,
  _source_row  int NOT NULL,
  _file_sha256 text NOT NULL,
  _batch_id    uuid NOT NULL REFERENCES bronze.load_log (batch_id),
  _loaded_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (_source_file, _file_sha256, _source_row)
);

CREATE TABLE bronze.offers (
  id           bigserial PRIMARY KEY,
  raw          jsonb NOT NULL,
  _source_file text NOT NULL,
  _source_row  int NOT NULL,
  _file_sha256 text NOT NULL,
  _batch_id    uuid NOT NULL REFERENCES bronze.load_log (batch_id),
  _loaded_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (_source_file, _file_sha256, _source_row)
);

-- Down Migration
DROP TABLE IF EXISTS
  bronze.offers,
  bronze.interviews,
  bronze.users,
  bronze.requisitions,
  bronze.stage_events,
  bronze.applications,
  bronze.candidates;
DROP TABLE IF EXISTS bronze.load_log;
