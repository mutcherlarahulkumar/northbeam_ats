import { Router } from 'express';
import { getCurrentUser, login } from '../handler/auth.handler.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { loginBodySchema, type AuthUser, type LoginBody } from '../model/auth.model.js';

export const authRouter = Router();

authRouter.post('/login', validate({ body: loginBodySchema }), async (_req, res) => {
  const { body } = res.locals.validated as { body: LoginBody };
  res.json(await login(body));
});

authRouter.get('/me', requireAuth, async (_req, res) => {
  res.json(await getCurrentUser(res.locals.user as AuthUser));
});
