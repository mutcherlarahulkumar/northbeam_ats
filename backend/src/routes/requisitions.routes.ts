import { Router } from 'express';
import { getApplications, getRequisitions } from '../handler/requisitions.handler.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import type { AuthUser } from '../model/auth.model.js';
import {
  applicationsQuerySchema,
  requisitionParamsSchema,
  requisitionsQuerySchema,
  type ApplicationsQuery,
  type RequisitionParams,
} from '../model/requisitions.model.js';

export const requisitionsRouter = Router();

requisitionsRouter.use(requireAuth);

requisitionsRouter.get('/', validate({ query: requisitionsQuerySchema }), async (_req, res) => {
  res.json(await getRequisitions(res.locals.user as AuthUser));
});

requisitionsRouter.get(
  '/:reqId/applications',
  validate({ params: requisitionParamsSchema, query: applicationsQuerySchema }),
  async (_req, res) => {
    const { params, query } = res.locals.validated as { params: RequisitionParams; query: ApplicationsQuery };
    res.json(await getApplications(res.locals.user as AuthUser, params.reqId, query));
  },
);
