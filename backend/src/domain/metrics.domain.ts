import { withUserContext } from '../db/db.js';
import type { MetricCatalogItem, MetricSummaryQuery, MetricTile } from '../model/metrics.model.js';

export async function listMetricCatalog(userId: string): Promise<MetricCatalogItem[]> {
  return withUserContext(userId, async (client) => {
    const { rows } = await client.query<MetricCatalogItem>(
      'SELECT name, description, unit, function FROM metrics.catalog ORDER BY name',
    );
    return rows;
  });
}

/** Dashboard tiles from metrics.summary, evaluated under the user's row-level security. */
export async function getMetricSummary(userId: string, { from, to, asOf }: MetricSummaryQuery): Promise<MetricTile[]> {
  return withUserContext(userId, async (client) => {
    const { rows } = await client.query<MetricTile>(
      'SELECT key, label, value::float8 AS value, display FROM metrics.summary($1::date, $2::date, $3::date)',
      [from, to, asOf],
    );
    return rows;
  });
}
