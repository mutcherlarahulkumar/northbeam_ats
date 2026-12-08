import { useQuery, type UseQueryResult } from '@tanstack/react-query'

import type { ApplicationsResponse, RequisitionsResponse } from '@/types/requisitions.types'

import { apiRequest, type ApiError, type QueryHookOptions } from './client'

export type GetRequisitionApplicationsRequest = {
  reqId: string
  page: number
  pageSize: number
}

export const requisitionsKeys = {
  all: ['requisitions'] as const,
  applications: (request: GetRequisitionApplicationsRequest) =>
    ['requisitions', request.reqId, 'applications', request.page, request.pageSize] as const,
}

export const getRequisitionsAPI = (): Promise<RequisitionsResponse> =>
  apiRequest<RequisitionsResponse>('/api/requisitions')

export const getRequisitionApplicationsAPI = ({
  reqId,
  page,
  pageSize,
}: GetRequisitionApplicationsRequest): Promise<ApplicationsResponse> => {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  return apiRequest<ApplicationsResponse>(`/api/requisitions/${encodeURIComponent(reqId)}/applications?${params}`)
}

export const useGetRequisitionsAPI = (
  options?: QueryHookOptions<RequisitionsResponse>,
): UseQueryResult<RequisitionsResponse, ApiError> =>
  useQuery<RequisitionsResponse, ApiError>({
    queryKey: requisitionsKeys.all,
    queryFn: getRequisitionsAPI,
    ...options,
  })

export const useGetRequisitionApplicationsAPI = (
  request: GetRequisitionApplicationsRequest,
  options?: QueryHookOptions<ApplicationsResponse>,
): UseQueryResult<ApplicationsResponse, ApiError> =>
  useQuery<ApplicationsResponse, ApiError>({
    queryKey: requisitionsKeys.applications(request),
    queryFn: () => getRequisitionApplicationsAPI(request),
    ...options,
  })
