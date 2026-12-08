"""
Decision: an offer's decision comes from status. decided_at is nulled for open offers in Silver.

Why status: it is the only field that distinguishes accepted / declined / open.
Why not "decided_at is filled in": it is filled for every offer, including all 91 open ones, so it would call
              every offer decided.
"""
from load import offers, valid_ids

filled = offers.decided_at.fillna("").ne("")
is_open = offers.status == "open"

print(f"open offers                    {is_open.sum()}")
print(f"open offers with decided_at    {(is_open & filled).sum()}")
print(f"'decided' by decided_at        {filled.sum()} of {len(offers)}")
print(f"by status, valid reqs          {offers[offers.application_id.isin(valid_ids)].status.value_counts().to_dict()}")
assert (is_open & filled).sum() == is_open.sum()
