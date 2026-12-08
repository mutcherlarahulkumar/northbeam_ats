"""
Decision: offer acceptance rate = accepted / (accepted + declined) x 100 on valid reqs, open offers excluded.
Every metric rounds half away from zero in exact decimal arithmetic. Result: 51.25 -> 51.3 (the control says 51.2).

Why half away from zero: it is what business readers expect, and it is Postgres round(numeric, n), where the metric lives.
Why not half-to-even or truncate: both give 51.2 and would tie the control, but one figure cannot show which one
              the control used. Picking a rounding mode to make one number tie is adjusting the number.
Why not float: 164 / 320 * 100 in float is 51.24999999999999, so any rounding mode gives 51.2. That would be a
              silent tie produced by float error, not by a rule.
Why not numpy/pandas round: np.round rounds half to even, so it gives 51.2 even on an exact 51.25.
Why exclude open: CONTROL_TOTALS says "of offers that reached a decision".
"""
from decimal import Decimal, ROUND_DOWN, ROUND_HALF_EVEN, ROUND_HALF_UP
import numpy as np
from load import offers, valid_ids

n = offers[offers.application_id.isin(valid_ids)].status.value_counts()
accepted, declined = int(n["accepted"]), int(n["declined"])
rate = Decimal(accepted) / (accepted + declined) * 100
one_dp = Decimal("0.1")

print(f"accepted {accepted}, declined {declined}, open {n['open']} (excluded)")
print(f"exact                 {rate}")
print(f"float                 {accepted / (accepted + declined) * 100!r}")
print(f"np.round(51.25, 1)    {np.round(51.25, 1)}")
print(f"half-to-even          {rate.quantize(one_dp, ROUND_HALF_EVEN)}")
print(f"truncate              {rate.quantize(one_dp, ROUND_DOWN)}")
print(f"half-up (chosen)      {rate.quantize(one_dp, ROUND_HALF_UP)}")
assert rate.quantize(one_dp, ROUND_HALF_UP) == Decimal("51.3")
