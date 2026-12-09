import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

import { authKeys, useLoginAPI } from '@/api/auth.api'
import { tokenStorage } from '@/api/tokenStorage'

export function useLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const login = useLoginAPI()

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    login.mutate(
      { email, password },
      {
        onSuccess: ({ token, user }) => {
          queryClient.clear()
          tokenStorage.set(token)
          queryClient.setQueryData(authKeys.me, user)
          navigate('/', { replace: true })
        },
      },
    )
  }

  return {
    email,
    password,
    onEmailChange: setEmail,
    onPasswordChange: setPassword,
    onSubmit,
    isSubmitting: login.isPending,
    errorMessage: login.error?.message,
  }
}
