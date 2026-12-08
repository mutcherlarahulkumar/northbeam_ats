"""
Decision: a person = normalised phone number.

Why phone:      every phone has the same clean shape (+91 and 10 digits), and AGENTS.md names it as the key.
Why not candidate_id: one id per record, so a person entered twice counts twice.
Why not email:  41 phones carry more than one email (people change addresses), so email splits one person in two.
Why not email OR phone: a shared email chains different phones into one person. The 24 shared emails have
                matching names, but a matching name is a guess, not proof, and the merge is transitive.
"""
from load import candidates, norm_phone

phone = norm_phone(candidates.phone)
email = candidates.email.str.strip().str.lower()

# email OR phone = connected components: spread the smallest phone across shared emails, then shared phones,
# until nothing changes
label = phone.copy()
while True:
    new = label.groupby(email).transform("min").groupby(phone).transform("min")
    if new.equals(label):
        break
    label = new

print(f"candidate_id        {candidates.candidate_id.nunique()}")
print(f"email               {email.nunique()}")
print(f"email OR phone      {label.nunique()}")
print(f"phone (chosen)      {phone.nunique()}")
assert phone.nunique() == 560
