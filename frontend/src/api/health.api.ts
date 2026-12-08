import { apiRequest } from './client'
import type { HealthResponse } from '@/types/health.types'

export const healthKeys = {
  all: ['health'] as const,
}

export const healthApi = {
  get: () => apiRequest<HealthResponse>('/api/health'),
}
