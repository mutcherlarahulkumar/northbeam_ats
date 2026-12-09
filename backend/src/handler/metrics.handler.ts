import { getMetricSummary, listMetricCatalog } from '../domain/metrics.domain.js';
import type { AuthUser } from '../model/auth.model.js';
import type { MetricCatalogResponse, MetricSummaryQuery, MetricSummaryResponse } from '../model/metrics.model.js';

export async function getCatalog(user: AuthUser): Promise<MetricCatalogResponse> {
  return { items: await listMetricCatalog(user.id) };
}

export async function getSummary(user: AuthUser, range: MetricSummaryQuery): Promise<MetricSummaryResponse> {
  return { ...range, tiles: await getMetricSummary(user.id, range) };
}
