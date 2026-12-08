"""
Decision: unique people = 560. Count distinct normalised phones across every candidate record.

Why 560:     the orphan exclusion in CONTROL_TOTALS applies to records that reference a requisition: applications,
             and the events, interviews and offers hanging off them. A candidate record references no requisition, so it
             is never "a record that cannot be tied to a valid requisition". It ties the control figure.
Why not 559: that drops C00263 because their only application is on a missing requisition. It would treat a person
             with a bad application worse than one with no application at all, and the 60 who never applied are kept.
             (C00236 also has only orphan applications, but shares a phone with another record, so 559 keeps them.)
Why not 507: that drops the 60 candidates who never applied, but they are in the candidate pool.
"""
from load import applications, candidates, norm_phone

has_valid = applications.groupby("candidate_id").valid.any()
only_orphan = has_valid.index[~has_valid]
phone = norm_phone(candidates.phone)

all_records = phone.nunique()
applicants_only = phone[candidates.candidate_id.isin(has_valid.index[has_valid])].nunique()
drop_orphan_only = phone[~candidates.candidate_id.isin(only_orphan)].nunique()

print(f"only people with a valid application {applicants_only}")
print(f"drop orphan-only people              {drop_orphan_only}")
print(f"all records (chosen)                 {all_records}")
print(f"orphan-only candidates: {sorted(only_orphan)}")
assert all_records == 560
