import { pingDatabase } from '../domain/health.domain.js';
import type { HealthResponse } from '../model/health.model.js';

export async function getHealth(): Promise<HealthResponse> {
  const dbUp = await pingDatabase();
  return {
    status: dbUp ? 'ok' : 'degraded',
    database: dbUp ? 'up' : 'down',
    timestamp: new Date().toISOString(),
  };
}
