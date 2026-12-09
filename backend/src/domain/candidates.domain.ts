import { withUserContext } from '../db/db.js';
import type {
  CandidateApplication,
  CandidateListItem,
  CandidatesQuery,
  CandidateProfile,
} from '../model/candidates.model.js';

// Visible people with their visible applications' current stages. Row-level security on dim_person, dim_candidate and
// the facts decides who and what is visible: a hiring manager or recruiter sees only people who applied to one of
// their requisitions, and only those applications. $1 (name) and $2 (stage) only narrow.
const PEOPLE = `
  WITH apps AS (
    SELECT c.person_sk, s.stage_name, s.stage_order
    FROM gold.fct_application a
    JOIN gold.dim_requisition r ON r.requisition_sk = a.req_sk AND r.is_valid
    JOIN gold.dim_candidate c ON c.candidate_sk = a.candidate_sk
    JOIN gold.fct_stage_interval i ON i.application_sk = a.application_sk AND i.valid_to IS NULL
    JOIN gold.dim_stage s ON s.stage_sk = i.stage_sk
  ),
  people AS (
    SELECT p.display_name AS name,
           (SELECT min(c.candidate_id) FROM gold.dim_candidate c WHERE c.person_sk = p.person_sk) AS candidate_id,
           count(apps.person_sk)::int AS application_count,
           coalesce(array_agg(DISTINCT apps.stage_order) FILTER (WHERE apps.stage_order IS NOT NULL), '{}') AS stage_orders
    FROM gold.dim_person p
    LEFT JOIN apps ON apps.person_sk = p.person_sk
    GROUP BY p.person_sk, p.display_name
  )
  SELECT * FROM people
  WHERE candidate_id IS NOT NULL
    AND ($1::text IS NULL OR name ILIKE '%' || replace(replace(replace($1, '\\', '\\\\'), '%', '\\%'), '_', '\\_') || '%')
    AND ($2::text IS NULL OR (SELECT stage_order FROM gold.dim_stage WHERE stage_name = $2) = ANY (stage_orders))`;

export async function listCandidates(
  userId: string,
  { q, stage, page, pageSize }: CandidatesQuery,
): Promise<{ items: CandidateListItem[]; total: number }> {
  return withUserContext(userId, async (client) => {
    const filters = [q || null, stage ?? null];
    const count = await client.query<{ total: number }>(`SELECT count(*)::int AS total FROM (${PEOPLE}) x`, filters);
    const { rows } = await client.query<CandidateListItem>(
      `SELECT x.candidate_id AS "candidateId", x.name, x.application_count AS "applicationCount",
              array(SELECT s.stage_name FROM gold.dim_stage s WHERE s.stage_order = ANY (x.stage_orders)
                    ORDER BY s.stage_order) AS "currentStages"
       FROM (${PEOPLE}) x
       ORDER BY x.name, x.candidate_id
       LIMIT $3 OFFSET ($4::int - 1) * $3`,
      [...filters, pageSize, page],
    );
    return { items: rows, total: count.rows[0]!.total };
  });
}

/**
 * The person behind a candidate record, with every application of that person the user may see (across all their
 * candidate records). Returns null when the record does not exist or row-level security hides it.
 */
export async function findCandidateProfile(userId: string, candidateId: string): Promise<CandidateProfile | null> {
  return withUserContext(userId, async (client) => {
    const person = await client.query<{ person_sk: string; name: string }>(
      `SELECT p.person_sk, p.display_name AS name
       FROM gold.dim_candidate c JOIN gold.dim_person p ON p.person_sk = c.person_sk
       WHERE c.candidate_id = $1`,
      [candidateId],
    );
    if (person.rows.length === 0) return null;
    const { person_sk: personSk, name } = person.rows[0]!;

    const { rows: applications } = await client.query<CandidateApplication>(
      `SELECT a.application_id AS "applicationId", r.req_id AS "reqId", r.title AS "requisitionTitle", r.department,
              s.stage_name AS "currentStage", to_char(a.applied_at, 'YYYY-MM-DD HH24:MI:SS') AS "appliedAt"
       FROM gold.fct_application a
       JOIN gold.dim_requisition r ON r.requisition_sk = a.req_sk AND r.is_valid
       JOIN gold.fct_stage_interval i ON i.application_sk = a.application_sk AND i.valid_to IS NULL
       JOIN gold.dim_stage s ON s.stage_sk = i.stage_sk
       WHERE a.person_sk = $1
       ORDER BY a.applied_at, a.application_id`,
      [personSk],
    );
    return { candidateId, name, applications };
  });
}
