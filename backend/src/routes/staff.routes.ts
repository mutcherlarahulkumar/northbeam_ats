import { Router } from 'express';
import { getStaff, getStaffApplications, getStaffProfile } from '../handler/staff.handler.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import type { AuthUser } from '../model/auth.model.js';
import { applicationsQuerySchema, type ApplicationsQuery } from '../model/requisitions.model.js';
import { staffParamsSchema, staffQuerySchema, type StaffParams, type StaffQuery } from '../model/staff.model.js';

export const staffRouter = Router();

staffRouter.use(requireAuth);

staffRouter.get('/', validate({ query: staffQuerySchema }), async (_req, res) => {
  const { query } = res.locals.validated as { query: StaffQuery };
  res.json(await getStaff(res.locals.user as AuthUser, query));
});

staffRouter.get('/:userId', validate({ params: staffParamsSchema }), async (_req, res) => {
  const { params } = res.locals.validated as { params: StaffParams };
  res.json(await getStaffProfile(res.locals.user as AuthUser, params.userId));
});

staffRouter.get(
  '/:userId/applications',
  validate({ params: staffParamsSchema, query: applicationsQuerySchema }),
  async (_req, res) => {
    const { params, query } = res.locals.validated as { params: StaffParams; query: ApplicationsQuery };
    res.json(await getStaffApplications(res.locals.user as AuthUser, params.userId, query));
  },
);
