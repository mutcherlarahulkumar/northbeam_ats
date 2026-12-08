// Mirrors backend/src/model/health.model.ts. Shapes only — no logic.
export type HealthResponse = {
  status: 'ok' | 'degraded'
  database: 'up' | 'down'
  timestamp: string
}
