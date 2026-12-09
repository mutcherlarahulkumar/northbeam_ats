import { Router } from 'express';
import { getCatalog, getSummary } from '../handler/metrics.handler.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import type { AuthUser } from '../model/auth.model.js';
import { metricSummaryQuerySchema, type MetricSummaryQuery } from '../model/metrics.model.js';

export const metricsRouter = Router();

metricsRouter.use(requireAuth);

metricsRouter.get('/', async (_req, res) => {
  res.json(await getCatalog(res.locals.user as AuthUser));
});

metricsRouter.get('/summary', validate({ query: metricSummaryQuerySchema }), async (_req, res) => {
  const { query } = res.locals.validated as { query: MetricSummaryQuery };
  res.json(await getSummary(res.locals.user as AuthUser, query));
});
