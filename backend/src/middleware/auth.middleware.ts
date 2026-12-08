import type { RequestHandler } from 'express';
import { verifyAccessToken } from '../utils/jwt.js';
import { UnauthorizedError } from '../utils/errors.js';
import type { AuthUser } from '../model/auth.model.js';

/**
 * Requires `Authorization: Bearer <jwt>`. On success sets res.locals.user.
 * This is the ONLY source of the current user's identity for the rest of the request.
 */
export const requireAuth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new UnauthorizedError();
  }

  try {
    const payload = verifyAccessToken(header.slice('Bearer '.length).trim());
    const user: AuthUser = { id: payload.sub, role: payload.role };
    res.locals.user = user;
    req.log?.setBindings({ userId: user.id, role: user.role });
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }

  next();
};
