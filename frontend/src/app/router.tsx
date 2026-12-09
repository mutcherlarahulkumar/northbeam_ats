import { Navigate, createBrowserRouter } from 'react-router-dom'

import { ProtectedRoute } from '@/components/ProtectedRoute'
import { CandidatePage } from '@/pages/CandidatePage'
import { DashboardPage } from '@/pages/DashboardPage'
import { LoginPage } from '@/pages/LoginPage'
import { PeoplePage } from '@/pages/PeoplePage'
import { RequisitionPage } from '@/pages/RequisitionPage'
import { StaffPage } from '@/pages/StaffPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/requisitions/:reqId', element: <RequisitionPage /> },
      { path: '/people', element: <PeoplePage /> },
      { path: '/candidates/:candidateId', element: <CandidatePage /> },
      { path: '/staff/:userId', element: <StaffPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
