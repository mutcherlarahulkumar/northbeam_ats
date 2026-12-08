import { Router } from 'express';
import { getHealth } from '../handler/health.handler.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  const health = await getHealth();
  res.status(health.status === 'ok' ? 200 : 503).json(health);
});
