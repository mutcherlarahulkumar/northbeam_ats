import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { candidatesRouter } from './candidates.routes.js';
import { healthRouter } from './health.routes.js';
import { metricsRouter } from './metrics.routes.js';
import { requisitionsRouter } from './requisitions.routes.js';
import { staffRouter } from './staff.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/metrics', metricsRouter);
apiRouter.use('/requisitions', requisitionsRouter);
apiRouter.use('/candidates', candidatesRouter);
apiRouter.use('/staff', staffRouter);
