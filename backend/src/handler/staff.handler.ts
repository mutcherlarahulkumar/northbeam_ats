import { listApplications, listRequisitionsOwnedBy } from '../domain/requisitions.domain.js';
import { findStaffMember, listStaff } from '../domain/staff.domain.js';
import type { AuthUser } from '../model/auth.model.js';
import type { ApplicationsQuery, ApplicationsResponse } from '../model/requisitions.model.js';
import type { StaffListResponse, StaffProfile, StaffQuery } from '../model/staff.model.js';
import { NotFoundError } from '../utils/errors.js';

const NOT_FOUND = 'Staff member not found';

export async function getStaff(user: AuthUser, query: StaffQuery): Promise<StaffListResponse> {
  return { items: await listStaff(user.id, query) };
}

export async function getStaffProfile(user: AuthUser, staffId: string): Promise<StaffProfile> {
  const member = await findStaffMember(user.id, staffId);
  if (!member) throw new NotFoundError(NOT_FOUND);
  return { user: member, requisitions: await listRequisitionsOwnedBy(user.id, staffId) };
}

export async function getStaffApplications(
  user: AuthUser,
  staffId: string,
  pageQuery: ApplicationsQuery,
): Promise<ApplicationsResponse> {
  const result = await listApplications(user.id, { staffId }, pageQuery);
  if (!result) throw new NotFoundError(NOT_FOUND);
  return { ...result, page: pageQuery.page, pageSize: pageQuery.pageSize };
}
