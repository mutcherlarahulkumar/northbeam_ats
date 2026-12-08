import { Navigate, createBrowserRouter } from 'react-router-dom'

import { ProtectedRoute } from '@/components/ProtectedRoute'
import { DashboardPage } from '@/pages/DashboardPage'
import { LoginPage } from '@/pages/LoginPage'
import { RequisitionPage } from '@/pages/RequisitionPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/requisitions/:reqId', element: <RequisitionPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
