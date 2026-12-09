-- gold.dim_stage: the fixed list of pipeline stages, in pipeline order.
TRUNCATE gold.dim_stage RESTART IDENTITY CASCADE;

INSERT INTO gold.dim_stage (stage_name, stage_order, is_terminal)
VALUES
  ('Applied',   1, false),
  ('Screen',    2, false),
  ('Interview', 3, false),
  ('Offer',     4, false),
  ('Hired',     5, true),
  ('Rejected',  6, true),
  ('Withdrawn', 7, true);
