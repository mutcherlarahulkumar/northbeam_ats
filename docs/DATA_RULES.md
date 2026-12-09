# Data rules

How raw ATS data in `data/raw/` becomes Silver, Gold and metrics. One rule per line. If code and this file disagree, one of them is a bug.

## Identity

- Person = normalised phone: digits only, drop a leading `91` country code (12 digits) or `0` (11 digits). Not email, not candidate_id.
- Email never merges people: 24 emails sit on more than one phone (51 records), and that is not treated as one person.
- `full_name` is trimmed and inner whitespace collapsed for display; it plays no part in identity.
- Candidates with no application are still people in the candidate pool.
- Repeat applications by the same person to the same requisition (65 pairs) stay separate applications; they are not deduplicated.

## Requisitions and orphans

- An application whose `req_id` is not in `requisitions.json` maps to the Unknown requisition member and is excluded from every metric, along with its stage events, interviews and offers.
- Interviews whose `application_id` is not in `applications.csv` (9 rows) stay in Bronze and are not loaded into Silver.
- Requisition `headcount` and `closed_date` are descriptive only: hires above headcount and applications after close are kept, not filtered.

## Stages

- An application's stage is a history built from `stage_events`; `applications.current_stage` and `is_active` are never read.
- Events are ordered by `event_seq` (`changed_at` ties within an application exist; `event_seq` breaks them).
- Stage as at day D = `to_stage` of the last event with `changed_at` before 00:00 on D+1.
- Timestamps carry no zone and are taken as local business time (Asia/Kolkata), no conversion.
- Application start is `applications.applied_at` (always equals the Applied event); `candidates.created_at` is not used for ordering.
- Hired date = the application's Hired event (there is at most one).

## Offers

- Department comes from the requisition, not the offer row.
- Engineering offer salaries are stored ×100: Silver divides `annual_salary` by 100 for offer rows labelled Engineering (on valid requisitions this is exactly the set whose requisition is Engineering).
- Offer decision comes from `status` only; `decided_at` is set to null in Silver for `open` offers.
- Offer status and stage history are not reconciled with each other: decisions come from offers, stage from events.
- `offered_at` describes the offer row; stage timing (e.g. "at Offer on D") always comes from events.

## Interviews

- `score` and `outcome` are kept as given: null scores are not imputed, and scores on no_show/pending rows are not dropped.

## Metrics (all over valid requisitions only)

- Unique people in pool = distinct normalised phones across every candidate record. Result **560**, ties the control. The orphan exclusion applies to records that reference a requisition (applications and their events, interviews and offers); a candidate record references none, so it is never excluded. That keeps C00263, whose only application is on an Unknown requisition, in the pool alongside the 60 candidates who never applied (dropping C00263 would give 559; counting only people with a valid application would give 507).
- At Offer as at D = applications whose stage as at D (rule above) is Offer. 2026-03-31 → 32.
- Time to hire = whole days, floor(first Hired `changed_at` − `applied_at`), for hires dated 2026-01-01 to 2026-06-30 inclusive; median = `percentile_cont(0.5)`. → 58 (97 hires).
- Total Engineering offered salary = sum of normalised `annual_salary` over offers on Engineering requisitions, any status. → 200,700,000.
- Offer acceptance rate = accepted ÷ (accepted + declined) × 100; open offers excluded. Raw value 164 ÷ 320 = 51.25.
- Rounding: every metric rounds half away from zero, in exact numeric arithmetic (Postgres `round(numeric, n)`), never float. Acceptance rate is therefore **51.3**; control total says 51.2 and does not tie. 51.2 would need half-even rounding or truncation, and one figure cannot tell those apart. A rounding mode is not chosen to make one control total tie.
