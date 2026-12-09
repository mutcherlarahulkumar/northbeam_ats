import { Router } from 'express';
import { getCandidateProfile, getCandidates } from '../handler/candidates.handler.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import type { AuthUser } from '../model/auth.model.js';
import {
  candidateParamsSchema,
  candidatesQuerySchema,
  type CandidateParams,
  type CandidatesQuery,
} from '../model/candidates.model.js';

export const candidatesRouter = Router();

candidatesRouter.use(requireAuth);

candidatesRouter.get('/', validate({ query: candidatesQuerySchema }), async (_req, res) => {
  const { query } = res.locals.validated as { query: CandidatesQuery };
  res.json(await getCandidates(res.locals.user as AuthUser, query));
});

candidatesRouter.get('/:candidateId', validate({ params: candidateParamsSchema }), async (_req, res) => {
  const { params } = res.locals.validated as { params: CandidateParams };
  res.json(await getCandidateProfile(res.locals.user as AuthUser, params.candidateId));
});
