import { useQuery, type UseQueryResult } from '@tanstack/react-query'

import type { CandidateProfile, CandidatesResponse } from '@/types/candidates.types'
import type { Stage } from '@/types/requisitions.types'

import { apiRequest, type ApiError, type QueryHookOptions } from './client'

export type GetCandidatesRequest = {
  q: string
  stage?: Stage
  page: number
  pageSize: number
}

export const candidatesKeys = {
  list: (request: GetCandidatesRequest) => ['candidates', 'list', request] as const,
  profile: (candidateId: string) => ['candidates', 'profile', candidateId] as const,
}

export const getCandidatesAPI = ({ q, stage, page, pageSize }: GetCandidatesRequest): Promise<CandidatesResponse> => {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  if (q) params.set('q', q)
  if (stage) params.set('stage', stage)
  return apiRequest<CandidatesResponse>(`/api/candidates?${params}`)
}

export const getCandidateProfileAPI = (candidateId: string): Promise<CandidateProfile> =>
  apiRequest<CandidateProfile>(`/api/candidates/${encodeURIComponent(candidateId)}`)

export const useGetCandidatesAPI = (
  request: GetCandidatesRequest,
  options?: QueryHookOptions<CandidatesResponse>,
): UseQueryResult<CandidatesResponse, ApiError> =>
  useQuery<CandidatesResponse, ApiError>({
    queryKey: candidatesKeys.list(request),
    queryFn: () => getCandidatesAPI(request),
    ...options,
  })

export const useGetCandidateProfileAPI = (
  candidateId: string,
  options?: QueryHookOptions<CandidateProfile>,
): UseQueryResult<CandidateProfile, ApiError> =>
  useQuery<CandidateProfile, ApiError>({
    queryKey: candidatesKeys.profile(candidateId),
    queryFn: () => getCandidateProfileAPI(candidateId),
    ...options,
  })
