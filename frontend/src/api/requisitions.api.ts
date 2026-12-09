import { useQuery, type UseQueryResult } from '@tanstack/react-query'

import type { ApplicationsResponse, RequisitionsResponse, Stage } from '@/types/requisitions.types'

import { apiRequest, type ApiError, type QueryHookOptions } from './client'

/** Whose applications to list: one requisition, or every requisition a staff member owns. */
export type ApplicationsScope = { reqId: string } | { userId: string }

export type GetApplicationsRequest = {
  scope: ApplicationsScope
  page: number
  pageSize: number
  stage?: Stage
}

export const requisitionsKeys = {
  all: ['requisitions'] as const,
  applications: ({ scope, page, pageSize, stage }: GetApplicationsRequest) =>
    ['applications', scope, page, pageSize, stage ?? 'all'] as const,
}

export const getRequisitionsAPI = (): Promise<RequisitionsResponse> =>
  apiRequest<RequisitionsResponse>('/api/requisitions')

export const getApplicationsAPI = ({ scope, page, pageSize, stage }: GetApplicationsRequest): Promise<ApplicationsResponse> => {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  if (stage) params.set('stage', stage)
  const base =
    'reqId' in scope
      ? `/api/requisitions/${encodeURIComponent(scope.reqId)}`
      : `/api/staff/${encodeURIComponent(scope.userId)}`
  return apiRequest<ApplicationsResponse>(`${base}/applications?${params}`)
}

export const useGetRequisitionsAPI = (
  options?: QueryHookOptions<RequisitionsResponse>,
): UseQueryResult<RequisitionsResponse, ApiError> =>
  useQuery<RequisitionsResponse, ApiError>({
    queryKey: requisitionsKeys.all,
    queryFn: getRequisitionsAPI,
    ...options,
  })

export const useGetApplicationsAPI = (
  request: GetApplicationsRequest,
  options?: QueryHookOptions<ApplicationsResponse>,
): UseQueryResult<ApplicationsResponse, ApiError> =>
  useQuery<ApplicationsResponse, ApiError>({
    queryKey: requisitionsKeys.applications(request),
    queryFn: () => getApplicationsAPI(request),
    ...options,
  })
