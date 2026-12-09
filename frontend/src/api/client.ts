import type { UseQueryOptions } from '@tanstack/react-query'

import { tokenStorage } from './tokenStorage'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown }

/**
 * The only place the frontend talks to the network.
 * Attaches the Bearer token, encodes JSON bodies and turns error responses into ApiError.
 * A 401 clears the stored token so the app falls back to the login screen.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options
  const token = tokenStorage.get()

  const res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const data: unknown = res.status === 204 ? undefined : await res.json().catch(() => undefined)

  if (!res.ok) {
    if (res.status === 401) tokenStorage.clear()
    const err = (data as { error?: { code?: string; message?: string; details?: unknown } })?.error
    throw new ApiError(res.status, err?.code ?? 'UNKNOWN', err?.message ?? res.statusText, err?.details)
  }

  return data as T
}

/** Extra react-query options a useXxxAPI hook accepts; the hook owns the key and the fetcher. */
export type QueryHookOptions<T> = Omit<UseQueryOptions<T, ApiError>, 'queryKey' | 'queryFn'>
