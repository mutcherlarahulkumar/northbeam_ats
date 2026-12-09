import { useGetStaffAPI } from '@/api/staff.api'
import type { UserRole } from '@/types/auth.types'

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  hiring_manager: 'Hiring manager',
  recruiter: 'Recruiter',
}

export function useStaffTable(role: UserRole) {
  const { data, isLoading, isError, error } = useGetStaffAPI(role)

  return {
    staff: data?.items ?? [],
    roleLabel: ROLE_LABELS[role],
    isLoading,
    isError,
    errorMessage: error?.message,
  }
}
