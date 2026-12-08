import { withUserContext } from '../db/db.js';
import type { ApplicationListItem, ApplicationsQuery, RequisitionSummary } from '../model/requisitions.model.js';

/** Visible requisitions with applications per current stage. Visibility is row-level security, not a filter here. */
export async function listRequisitions(userId: string): Promise<RequisitionSummary[]> {
  return withUserContext(userId, async (client) => {
    const { rows } = await client.query<RequisitionSummary>(
      `SELECT req_id AS "reqId", title, department, status,
              json_build_object('applied', applied, 'screen', screen, 'interview', interview, 'offer', offer,
                                'hired', hired, 'rejected', rejected, 'withdrawn', withdrawn) AS "stageCounts"
       FROM metrics.pipeline_by_requisition()`,
    );
    return rows;
  });
}

/**
 * One page of applications on a requisition, with each application's current stage (its open stage interval).
 * Returns null when the requisition does not exist or row-level security hides it from this user.
 */
export async function listApplications(
  userId: string,
  reqId: string,
  { page, pageSize }: ApplicationsQuery,
): Promise<{ items: ApplicationListItem[]; total: number } | null> {
  return withUserContext(userId, async (client) => {
    const req = await client.query<{ requisition_sk: string }>(
      'SELECT requisition_sk FROM gold.dim_requisition WHERE req_id = $1 AND is_valid',
      [reqId],
    );
    if (req.rows.length === 0) return null;
    const reqSk = req.rows[0]!.requisition_sk;

    const count = await client.query<{ total: number }>(
      'SELECT count(*)::int AS total FROM gold.fct_application WHERE req_sk = $1',
      [reqSk],
    );
    const { rows } = await client.query<ApplicationListItem>(
      `SELECT a.application_id AS "applicationId", c.full_name AS "candidateName", s.stage_name AS "currentStage",
              to_char(a.applied_at, 'YYYY-MM-DD HH24:MI:SS') AS "appliedAt"
       FROM gold.fct_application a
       JOIN gold.dim_candidate c ON c.candidate_sk = a.candidate_sk
       JOIN gold.fct_stage_interval i ON i.application_sk = a.application_sk AND i.valid_to IS NULL
       JOIN gold.dim_stage s ON s.stage_sk = i.stage_sk
       WHERE a.req_sk = $1
       ORDER BY a.applied_at, a.application_id
       LIMIT $2 OFFSET ($3::int - 1) * $2`,
      [reqSk, pageSize, page],
    );
    return { items: rows, total: count.rows[0]!.total };
  });
}
