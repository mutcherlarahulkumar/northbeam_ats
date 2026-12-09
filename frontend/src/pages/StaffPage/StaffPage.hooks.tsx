import { useParams } from 'react-router-dom'

import { useGetStaffProfileAPI } from '@/api/staff.api'
import { ROLE_LABELS } from '@/components/StaffTable/StaffTable.hooks'

export function useStaffPage() {
  const { userId = '' } = useParams<{ userId: string }>()
  const { data, isLoading, isError, error } = useGetStaffProfileAPI(userId)

  return {
    userId,
    profile: data,
    roleLabel: data ? ROLE_LABELS[data.user.role] : '',
    isLoading,
    isNotFound: error?.status === 404,
    isError,
    errorMessage: error?.message,
  }
}
