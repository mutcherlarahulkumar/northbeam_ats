import { useMutation, useQuery, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query'

import type { LoginResponse, PublicUser } from '@/types/auth.types'

import { apiRequest, type ApiError, type QueryHookOptions } from './client'

export const authKeys = {
  me: ['auth', 'me'] as const,
}

export type LoginRequest = {
  email: string
  password: string
}

export const loginAPI = (request: LoginRequest): Promise<LoginResponse> =>
  apiRequest<LoginResponse>('/api/auth/login', { method: 'POST', body: request })

export const getMeAPI = (): Promise<PublicUser> => apiRequest<PublicUser>('/api/auth/me')

export const useLoginAPI = (): UseMutationResult<LoginResponse, ApiError, LoginRequest> =>
  useMutation<LoginResponse, ApiError, LoginRequest>({ mutationFn: loginAPI })

export const useGetMeAPI = (options?: QueryHookOptions<PublicUser>): UseQueryResult<PublicUser, ApiError> =>
  useQuery<PublicUser, ApiError>({
    queryKey: authKeys.me,
    queryFn: getMeAPI,
    staleTime: Infinity,
    ...options,
  })
