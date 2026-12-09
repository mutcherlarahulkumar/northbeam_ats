import { findCandidateProfile, listCandidates } from '../domain/candidates.domain.js';
import type { AuthUser } from '../model/auth.model.js';
import type { CandidateProfile, CandidatesQuery, CandidatesResponse } from '../model/candidates.model.js';
import { NotFoundError } from '../utils/errors.js';

export async function getCandidates(user: AuthUser, query: CandidatesQuery): Promise<CandidatesResponse> {
  const result = await listCandidates(user.id, query);
  return { ...result, page: query.page, pageSize: query.pageSize };
}

/** 404 for a candidate that does not exist and for one unrelated to the user, so the two cannot be told apart. */
export async function getCandidateProfile(user: AuthUser, candidateId: string): Promise<CandidateProfile> {
  const profile = await findCandidateProfile(user.id, candidateId);
  if (!profile) throw new NotFoundError('Candidate not found');
  return profile;
}
