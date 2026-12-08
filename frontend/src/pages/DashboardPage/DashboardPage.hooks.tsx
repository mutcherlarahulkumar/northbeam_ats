import { useGetMetricSummaryAPI } from '@/api/metrics.api'

export function useDashboardPage() {
  const { data, isLoading, isError, error } = useGetMetricSummaryAPI()

  return {
    tiles: data?.tiles ?? [],
    isLoading,
    isError,
    errorMessage: error?.message,
  }
}
