"""
Decision: "at Offer as at 2026-03-31" = the stage from the last event before 00:00 on 2026-04-01 (close of day),
on valid requisitions only. Result: 32.

Why close of day: CONTROL_TOTALS says "position at the close of that day".
Why not start of day: that misses events during the 31st (it gives 32 here too, but only because none moved Offer that day).
Why not current_stage: that is today's position, not the position on 2026-03-31 (and it is stale, see 03).
Why not keep orphans: see 06.
"""
import pandas as pd
from load import applications, stage_at, valid_ids

close_stage = stage_at(pd.Timestamp("2026-04-01"))
start_stage = stage_at(pd.Timestamp("2026-03-31"))

close = (close_stage.reindex(valid_ids) == "Offer").sum()
start = (start_stage.reindex(valid_ids) == "Offer").sum()
with_orphans = (close_stage == "Offer").sum()
today = (applications.valid & (applications.current_stage == "Offer")).sum()

print(f"start of day                {start}")
print(f"current_stage today         {today}")
print(f"close of day, with orphans  {with_orphans}")
print(f"close of day (chosen)       {close}")
assert close == 32
