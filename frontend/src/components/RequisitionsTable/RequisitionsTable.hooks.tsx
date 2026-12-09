import { useGetRequisitionsAPI } from '@/api/requisitions.api'
import type { RequisitionSummary, StageCounts } from '@/types/requisitions.types'

export const STAGE_COLUMNS: { key: keyof StageCounts; label: string }[] = [
  { key: 'applied', label: 'Applied' },
  { key: 'screen', label: 'Screen' },
  { key: 'interview', label: 'Interview' },
  { key: 'offer', label: 'Offer' },
  { key: 'hired', label: 'Hired' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'withdrawn', label: 'Withdrawn' },
]

/** Lists the given requisitions, or fetches every requisition the user can see when none are given. */
export function useRequisitionsTable(given?: RequisitionSummary[]) {
  const { data, isLoading, isError, error } = useGetRequisitionsAPI({ enabled: given === undefined })

  return {
    requisitions: given ?? data?.items ?? [],
    isLoading,
    isError,
    errorMessage: error?.message,
  }
}
