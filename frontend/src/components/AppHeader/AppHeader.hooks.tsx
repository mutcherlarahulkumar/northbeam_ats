import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { useGetMeAPI } from '@/api/auth.api'
import { tokenStorage } from '@/api/tokenStorage'

export function useAppHeader() {
  const { data: user } = useGetMeAPI()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const logout = () => {
    tokenStorage.clear()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return {
    userName: user?.name,
    logout,
  }
}
