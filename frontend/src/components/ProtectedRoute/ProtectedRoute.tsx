import { Navigate, Outlet } from 'react-router-dom'

import { useProtectedRoute } from './ProtectedRoute.hooks'
import { styles } from './ProtectedRoute.styles'

export function ProtectedRoute() {
  const { hasToken, isLoading, isError, errorMessage } = useProtectedRoute()

  if (!hasToken) return <Navigate to="/login" replace />
  if (isLoading) return <p style={styles.message}>Loading…</p>
  if (isError) {
    return (
      <p role="alert" style={styles.error}>
        Could not load your account: {errorMessage}
      </p>
    )
  }

  return <Outlet />
}
