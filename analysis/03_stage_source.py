"""
Decision: an application's stage comes from the stage_events history; applications.current_stage is never read.

Why events:   they are the record of what happened, and they let us ask "what stage on date D?".
Why not current_stage: it disagrees with the last event for 96 applications (it lags; e.g. still Offer after Hired).
              It also only gives today's stage, not the stage on a past date.
Why not is_active either: it happens to match the events (0 mismatches), but it is derived, so we derive it ourselves.
"""
from load import applications, stage_events

apps = applications.set_index("application_id")
apps["last_event"] = stage_events.groupby("application_id").to_stage.last()

mismatch = apps[apps.current_stage != apps.last_event]
ENDED = {"Hired", "Rejected", "Withdrawn"}
active_wrong = ((apps.is_active == "true") == apps.last_event.isin(ENDED)).sum()

print(f"current_stage != last event   {len(mismatch)}")
print(mismatch.groupby(["current_stage", "last_event"]).size().sort_values(ascending=False).to_string())
print(f"is_active != events           {active_wrong}")
assert len(mismatch) == 96
