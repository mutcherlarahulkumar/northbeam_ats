import { withUserContext } from '../db/db.js';
import type { ApplicationListItem, ApplicationsQuery, RequisitionSummary } from '../model/requisitions.model.js';

const REQUISITION_SUMMARY_COLUMNS = `p.req_id AS "reqId", p.title, p.department, p.status,
  json_build_object('applied', p.applied, 'screen', p.screen, 'interview', p.interview, 'offer', p.offer,
                    'hired', p.hired, 'rejected', p.rejected, 'withdrawn', p.withdrawn) AS "stageCounts"`;

/** Visible requisitions with applications per current stage. Visibility is row-level security, not a filter here. */
export async function listRequisitions(userId: string): Promise<RequisitionSummary[]> {
  return withUserContext(userId, async (client) => {
    const { rows } = await client.query<RequisitionSummary>(
      `SELECT ${REQUISITION_SUMMARY_COLUMNS} FROM metrics.pipeline_by_requisition() p`,
    );
    return rows;
  });
}

/** Visible requisitions on which staffId is the hiring manager or the recruiter. */
export async function listRequisitionsOwnedBy(userId: string, staffId: string): Promise<RequisitionSummary[]> {
  return withUserContext(userId, async (client) => {
    const { rows } = await client.query<RequisitionSummary>(
      `SELECT ${REQUISITION_SUMMARY_COLUMNS}
       FROM metrics.pipeline_by_requisition() p
       JOIN gold.dim_requisition r ON r.req_id = p.req_id
       WHERE $1 IN (r.hiring_manager_id, r.recruiter_id)
       ORDER BY p.req_id`,
      [staffId],
    );
    return rows;
  });
}

/** Whose applications to list: one requisition, or every requisition a staff member owns. */
export type ApplicationScope = { reqId: string } | { staffId: string };

// Applications on valid requisitions with their current stage (the open stage interval). Row-level security limits
// the rows to what the signed-in user may see; $1 / $2 / $3 only narrow further.
const SCOPED_APPLICATIONS = `
  FROM gold.fct_application a
  JOIN gold.dim_requisition r ON r.requisition_sk = a.req_sk AND r.is_valid
  JOIN gold.dim_candidate c ON c.candidate_sk = a.candidate_sk
  JOIN gold.fct_stage_interval i ON i.application_sk = a.application_sk AND i.valid_to IS NULL
  JOIN gold.dim_stage s ON s.stage_sk = i.stage_sk
  WHERE ($1::text IS NULL OR r.req_id = $1)
    AND ($2::text IS NULL OR $2 IN (r.hiring_manager_id, r.recruiter_id))
    AND ($3::text IS NULL OR s.stage_name = $3)`;

/**
 * One page of applications in a scope. Returns null when the requisition, or the staff member, does not exist or is
 * not visible to this user, so the caller can answer 404 for both.
 */
export async function listApplications(
  userId: string,
  scope: ApplicationScope,
  { page, pageSize, stage }: ApplicationsQuery,
): Promise<{ items: ApplicationListItem[]; total: number } | null> {
  return withUserContext(userId, async (client) => {
    const visible =
      'reqId' in scope
        ? await client.query('SELECT 1 FROM gold.dim_requisition WHERE req_id = $1 AND is_valid', [scope.reqId])
        : await client.query('SELECT 1 FROM gold.visible_staff_ids() id WHERE id = $1', [scope.staffId]);
    if (visible.rows.length === 0) return null;

    const filters = ['reqId' in scope ? scope.reqId : null, 'staffId' in scope ? scope.staffId : null, stage ?? null];
    const count = await client.query<{ total: number }>(`SELECT count(*)::int AS total ${SCOPED_APPLICATIONS}`, filters);
    const { rows } = await client.query<ApplicationListItem>(
      `SELECT a.application_id AS "applicationId", c.candidate_id AS "candidateId", c.full_name AS "candidateName",
              r.req_id AS "reqId", r.title AS "requisitionTitle", s.stage_name AS "currentStage",
              to_char(a.applied_at, 'YYYY-MM-DD HH24:MI:SS') AS "appliedAt"
       ${SCOPED_APPLICATIONS}
       ORDER BY a.applied_at, a.application_id
       LIMIT $4 OFFSET ($5::int - 1) * $4`,
      [...filters, pageSize, page],
    );
    return { items: rows, total: count.rows[0]!.total };
  });
}
