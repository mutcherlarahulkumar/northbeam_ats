import { Router } from 'express';
import { healthRouter } from './health.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
// Mount new feature routers here, e.g. apiRouter.use('/metrics', metricsRouter);
