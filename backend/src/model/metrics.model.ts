import { z } from 'zod';

/** One row of metrics.catalog (GET /api/metrics). */
export const metricCatalogItemSchema = z.object({
  name: z.string(),
  description: z.string(),
  unit: z.string(),
  function: z.string(),
});
export type MetricCatalogItem = z.infer<typeof metricCatalogItemSchema>;

export const metricCatalogResponseSchema = z.object({
  items: z.array(metricCatalogItemSchema),
});
export type MetricCatalogResponse = z.infer<typeof metricCatalogResponseSchema>;

/** GET /api/metrics/summary query. Dates are YYYY-MM-DD; from must not be after to. Unknown keys are dropped. */
export const metricSummaryQuerySchema = z
  .object({
    from: z.iso.date().default('2026-01-01'),
    to: z.iso.date().default('2026-06-30'),
    asOf: z.iso.date().default('2026-03-31'),
  })
  .refine((q) => q.from <= q.to, { message: 'from must not be after to', path: ['from'] });
export type MetricSummaryQuery = z.infer<typeof metricSummaryQuerySchema>;

/** One dashboard tile: value is the metric's exact number (null when there is no data), display is shown as-is. */
export const metricTileSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.number().nullable(),
  display: z.string(),
});
export type MetricTile = z.infer<typeof metricTileSchema>;

export const metricSummaryResponseSchema = z.object({
  from: z.string(),
  to: z.string(),
  asOf: z.string(),
  tiles: z.array(metricTileSchema),
});
export type MetricSummaryResponse = z.infer<typeof metricSummaryResponseSchema>;
