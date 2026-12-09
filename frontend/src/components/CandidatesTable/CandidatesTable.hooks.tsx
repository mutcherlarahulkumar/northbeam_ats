import { keepPreviousData } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'

import { useGetCandidatesAPI } from '@/api/candidates.api'
import type { Stage } from '@/types/requisitions.types'

const PAGE_SIZE = 25

export function useCandidatesTable() {
  const [search, setSearch] = useState('')
  const [stage, setStage] = useState<Stage | undefined>()
  const [page, setPage] = useState(1)
  const q = useDeferredValue(search.trim())
  const { data, isLoading, isError, error, isPlaceholderData } = useGetCandidatesAPI(
    { q, stage, page, pageSize: PAGE_SIZE },
    { placeholderData: keepPreviousData },
  )

  return {
    candidates: data?.items ?? [],
    total: data?.total,
    page,
    search,
    stage,
    onSearchChange: (value: string) => {
      setSearch(value)
      setPage(1)
    },
    onStageChange: (value: Stage | undefined) => {
      setStage(value)
      setPage(1)
    },
    hasPrevious: page > 1,
    hasNext: data !== undefined && !isPlaceholderData && page * data.pageSize < data.total,
    goPrevious: () => setPage((p) => p - 1),
    goNext: () => setPage((p) => p + 1),
    isLoading,
    isError,
    errorMessage: error?.message,
  }
}
