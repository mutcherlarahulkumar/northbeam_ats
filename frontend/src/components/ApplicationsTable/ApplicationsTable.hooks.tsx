import { keepPreviousData } from '@tanstack/react-query'
import { useState } from 'react'

import { useGetRequisitionApplicationsAPI } from '@/api/requisitions.api'

const PAGE_SIZE = 25

/** Paging state for one requisition. Mount with key={reqId} so a new requisition starts on page 1. */
export function useApplicationsTable(reqId: string) {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, error, isPlaceholderData } = useGetRequisitionApplicationsAPI(
    { reqId, page, pageSize: PAGE_SIZE },
    { placeholderData: keepPreviousData },
  )

  return {
    applications: data?.items ?? [],
    page,
    total: data?.total,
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
