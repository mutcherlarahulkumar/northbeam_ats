import { useParams } from 'react-router-dom'

import { useGetCandidateProfileAPI } from '@/api/candidates.api'

export function useCandidatePage() {
  const { candidateId = '' } = useParams<{ candidateId: string }>()
  const { data, isLoading, isError, error } = useGetCandidateProfileAPI(candidateId)

  return {
    profile: data,
    isLoading,
    isNotFound: error?.status === 404,
    isError,
    errorMessage: error?.message,
  }
}
