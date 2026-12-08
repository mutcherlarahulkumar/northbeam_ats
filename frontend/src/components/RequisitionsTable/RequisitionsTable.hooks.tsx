import { useGetRequisitionsAPI } from '@/api/requisitions.api'
import type { StageCounts } from '@/types/requisitions.types'

export const STAGE_COLUMNS: { key: keyof StageCounts; label: string }[] = [
  { key: 'applied', label: 'Applied' },
  { key: 'screen', label: 'Screen' },
  { key: 'interview', label: 'Interview' },
  { key: 'offer', label: 'Offer' },
  { key: 'hired', label: 'Hired' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'withdrawn', label: 'Withdrawn' },
]

export function useRequisitionsTable() {
  const { data, isLoading, isError, error } = useGetRequisitionsAPI()

  return {
    requisitions: data?.items ?? [],
    isLoading,
    isError,
    errorMessage: error?.message,
  }
}
