"""
Decision: an application whose req_id is not in requisitions.json maps to the Unknown requisition member and is excluded
from metrics, along with everything hanging off it. Interviews whose application_id does not exist stay in Bronze only.

Why exclude: CONTROL_TOTALS says figures exclude records not tied to a valid requisition, and with no requisition we
             have no department, owner or hiring manager (so row-level security has nobody to grant it to).
Why not drop them at load: they are real rows. Keeping them in Bronze/Silver keeps them visible and countable.
Why not keep them in metrics: they shift the numbers (e.g. 32 -> 43 at Offer, 97 -> 104 hires).
"""
from load import applications, interviews, offers, stage_events

orphan = applications[~applications.valid]
known = interviews.application_id.isin(applications.application_id)

print(f"applications on missing reqs  {len(orphan)}  ({orphan.req_id.nunique()} req_ids)")
print(f"  their stage events          {stage_events.application_id.isin(orphan.application_id).sum()}")
print(f"  their offers                {offers.application_id.isin(orphan.application_id).sum()}")
print(f"  their interviews            {interviews.application_id.isin(orphan.application_id).sum()}")
print(f"interviews on missing apps    {(~known).sum()}")
assert len(orphan) == 23
