import { useQuery } from '@tanstack/react-query'
import { healthApi, healthKeys } from '@/api/health.api'

export function useHealthStatus() {
  const { data, isLoading, isError } = useQuery({
    queryKey: healthKeys.all,
    queryFn: healthApi.get,
    refetchInterval: 30_000,
  })

  return {
    isLoading,
    isError,
    apiUp: !isError && !!data,
    databaseUp: data?.database === 'up',
  }
}
