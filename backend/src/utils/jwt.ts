import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { authTokenPayloadSchema, type AuthTokenPayload } from '../model/auth.model.js';

const ALGORITHM = 'HS256';

export function signAccessToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

/** Verifies signature, algorithm and expiry, then checks the payload shape. Throws if invalid. */
export function verifyAccessToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
  return authTokenPayloadSchema.parse(decoded);
}
