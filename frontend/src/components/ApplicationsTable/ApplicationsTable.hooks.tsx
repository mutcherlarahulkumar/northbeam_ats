import { keepPreviousData } from '@tanstack/react-query'
import { useState } from 'react'

import { useGetApplicationsAPI, type ApplicationsScope } from '@/api/requisitions.api'
import type { Stage } from '@/types/requisitions.types'

const PAGE_SIZE = 25

/** Paging and stage filter for one scope. Mount with a key per scope so a new one starts on page 1. */
export function useApplicationsTable(scope: ApplicationsScope) {
  const [page, setPage] = useState(1)
  const [stage, setStage] = useState<Stage | undefined>()
  const { data, isLoading, isError, error, isPlaceholderData } = useGetApplicationsAPI(
    { scope, page, pageSize: PAGE_SIZE, stage },
    { placeholderData: keepPreviousData },
  )

  return {
    applications: data?.items ?? [],
    page,
    total: data?.total,
    stage,
    onStageChange: (value: Stage | undefined) => {
      setStage(value)
      setPage(1)
    },
    hasPrevious: page > 1,
    hasNext: data !== undefined && !isPlaceholderData && page * data.pageSize < data.total,
    goPrevious: () => setPage((p) => p - 1),
    goNext: () => setPage((p) => p + 1),
    isLoading,
    isNotFound: error?.status === 404,
    isError,
    errorMessage: error?.message,
  }
}
