import { useGetMeAPI } from '@/api/auth.api'
import { tokenStorage } from '@/api/tokenStorage'

/** Signed in = a stored token that /api/auth/me accepts. The API decides what the user may see; no role checks here. */
export function useProtectedRoute() {
  const hasToken = tokenStorage.get() !== null
  const { isLoading, isError, error } = useGetMeAPI({ enabled: hasToken })

  return {
    hasToken,
    isLoading,
    isError,
    errorMessage: error?.message,
  }
}
