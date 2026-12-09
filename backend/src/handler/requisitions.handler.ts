import { listApplications, listRequisitions } from '../domain/requisitions.domain.js';
import type { AuthUser } from '../model/auth.model.js';
import type { ApplicationsQuery, ApplicationsResponse, RequisitionsResponse } from '../model/requisitions.model.js';
import { NotFoundError } from '../utils/errors.js';

export async function getRequisitions(user: AuthUser): Promise<RequisitionsResponse> {
  return { items: await listRequisitions(user.id) };
}

/** 404 for a requisition that does not exist and for one the user may not see, so the two cannot be told apart. */
export async function getApplications(
  user: AuthUser,
  reqId: string,
  pageQuery: ApplicationsQuery,
): Promise<ApplicationsResponse> {
  const result = await listApplications(user.id, { reqId }, pageQuery);
  if (!result) throw new NotFoundError('Requisition not found');
  return { ...result, page: pageQuery.page, pageSize: pageQuery.pageSize };
}
