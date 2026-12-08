"""
Decision: order an application's events by event_seq.

Why event_seq: it is unique, and it breaks ties. 60 pairs of events in one application share the same changed_at.
Why not changed_at: a tie leaves the order undefined. On this data it gives the same answers, but only by luck.
"""
from load import stage_events

# stage_events is already sorted by application_id, event_seq
prev = stage_events.groupby("application_id").changed_at.shift()
ties = (stage_events.changed_at == prev).sum()
backwards = (stage_events.changed_at < prev).sum()

print(f"same changed_at within an application (pairs)  {ties}")
print(f"event_seq order contradicts changed_at          {backwards}")
assert backwards == 0
