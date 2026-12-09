import { useQuery, type UseQueryResult } from '@tanstack/react-query'

import type { UserRole } from '@/types/auth.types'
import type { StaffListResponse, StaffProfile } from '@/types/staff.types'

import { apiRequest, type ApiError, type QueryHookOptions } from './client'

export const staffKeys = {
  list: (role: UserRole) => ['staff', 'list', role] as const,
  profile: (userId: string) => ['staff', 'profile', userId] as const,
}

export const getStaffAPI = (role: UserRole): Promise<StaffListResponse> =>
  apiRequest<StaffListResponse>(`/api/staff?${new URLSearchParams({ role })}`)

export const getStaffProfileAPI = (userId: string): Promise<StaffProfile> =>
  apiRequest<StaffProfile>(`/api/staff/${encodeURIComponent(userId)}`)

export const useGetStaffAPI = (
  role: UserRole,
  options?: QueryHookOptions<StaffListResponse>,
): UseQueryResult<StaffListResponse, ApiError> =>
  useQuery<StaffListResponse, ApiError>({
    queryKey: staffKeys.list(role),
    queryFn: () => getStaffAPI(role),
    ...options,
  })

export const useGetStaffProfileAPI = (
  userId: string,
  options?: QueryHookOptions<StaffProfile>,
): UseQueryResult<StaffProfile, ApiError> =>
  useQuery<StaffProfile, ApiError>({
    queryKey: staffKeys.profile(userId),
    queryFn: () => getStaffProfileAPI(userId),
    ...options,
  })
