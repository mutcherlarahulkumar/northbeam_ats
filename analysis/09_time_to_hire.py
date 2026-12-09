"""
Decision: time to hire = whole days, floor(Hired event changed_at - applied_at), for hires dated 2026-01-01..2026-06-30,
on valid reqs. The median is percentile_cont(0.5). Result: 58 (97 hires).

Why whole days, floored: a hire 58 days and 20 hours after applying took 58 full days. It is also what "days" means in
              CONTROL_TOTALS.
Why not calendar-date difference: it counts midnights, so 23:59 -> 00:01 next day = 1 day. It ties here, but not in general.
Why filter by hire date: the window describes "hires between", not applications between.
Why not keep orphans: see 06 (it gives 104 hires, median 58.5).
"""
import numpy as np
import pandas as pd
from load import applications, stage_events

hired_at = stage_events[stage_events.to_stage == "Hired"].groupby("application_id").changed_at.first()
h = applications.set_index("application_id").assign(hired_at=hired_at).dropna(subset=["hired_at"])
h = h[(h.hired_at >= pd.Timestamp("2026-01-01")) & (h.hired_at < pd.Timestamp("2026-07-01"))]

floor_days = (h.hired_at - h.applied_at).dt.days
date_diff = (h.hired_at.dt.normalize() - h.applied_at.dt.normalize()).dt.days
chosen = floor_days[h.valid]

print(f"calendar-date diff     median {np.median(date_diff[h.valid])}")
print(f"with orphans           median {np.median(floor_days)}  n={len(floor_days)}")
print(f"floor days (chosen)    median {np.median(chosen)}  n={len(chosen)}")
assert np.median(chosen) == 58 and len(chosen) == 97
