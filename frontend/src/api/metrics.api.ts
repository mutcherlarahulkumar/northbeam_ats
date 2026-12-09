import { useQuery, type UseQueryResult } from '@tanstack/react-query'

import type { MetricSummaryResponse } from '@/types/metrics.types'

import { apiRequest, type ApiError, type QueryHookOptions } from './client'

export const metricsKeys = {
  summary: ['metrics', 'summary'] as const,
}

/** The API's default range (the control-total dates); the dashboard does not pick dates. */
export const getMetricSummaryAPI = (): Promise<MetricSummaryResponse> =>
  apiRequest<MetricSummaryResponse>('/api/metrics/summary')

export const useGetMetricSummaryAPI = (
  options?: QueryHookOptions<MetricSummaryResponse>,
): UseQueryResult<MetricSummaryResponse, ApiError> =>
  useQuery<MetricSummaryResponse, ApiError>({
    queryKey: metricsKeys.summary,
    queryFn: getMetricSummaryAPI,
    ...options,
  })
