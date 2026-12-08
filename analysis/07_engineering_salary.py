"""
Decision: department comes from the requisition. Salaries on offer rows labelled Engineering are divided by 100.
Total Engineering offered salary (valid reqs, any status) = 200,700,000.

Why from the requisition: the offer row is a copy, and the requisition is the source of truth for the role.
Why divide Engineering by 100: every Engineering offer is 90,000,000-300,000,000. Every other department is
              900,000-3,000,000. The Engineering figures are the same ladder x100.
Why key the fix on the offer row's label: the x100 is a defect in how those rows were written. On valid reqs the
              label and the requisition agree on every offer (0 mismatches), so both keys give the same total.
Why not leave raw: the total would read 20,070,000,000 INR.
"""
import numpy as np
from load import applications, offers, requisitions

o = (offers
     .merge(applications[["application_id", "req_id", "valid"]], on="application_id")
     .merge(requisitions[["req_id", "department"]], on="req_id", how="left", suffixes=("", "_req")))
o["salary_inr"] = np.where(o.department == "Engineering", o.annual_salary // 100, o.annual_salary)

valid = o[o.valid]
eng = valid[valid.department_req == "Engineering"]
labelled = o[o.department == "Engineering"].annual_salary
other = o[o.department != "Engineering"].annual_salary

print(f"Engineering raw range      {labelled.min():,} - {labelled.max():,}")
print(f"other departments range    {other.min():,} - {other.max():,}")
print(f"label != requisition dept  {(valid.department != valid.department_req).sum()}")
print(f"total raw                  {eng.annual_salary.sum():,}")
print(f"total /100 (chosen)        {eng.salary_inr.sum():,}")
assert eng.salary_inr.sum() == 200_700_000
