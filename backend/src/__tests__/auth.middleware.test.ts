import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requestLogger } from '../middleware/logger.middleware.js';
import { errorHandler } from '../middleware/error.middleware.js';
import { signAccessToken } from '../utils/jwt.js';

function testApp() {
  const app = express();
  app.use(requestLogger);
  app.get('/me', requireAuth, (_req, res) => res.json(res.locals.user));
  app.use(errorHandler);
  return app;
}

describe('requireAuth', () => {
  const app = testApp();

  it('rejects requests without a bearer token', async () => {
    const res = await request(app).get('/me');
    expect(res.status).toBe(401);
  });

  it('rejects a token signed with another secret', async () => {
    const forged = jwt.sign({ sub: 'U013', role: 'admin' }, 'some-other-secret-that-is-long-enough');
    const res = await request(app).get('/me').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects an unsigned (alg=none) token', async () => {
    const unsigned = jwt.sign({ sub: 'U013', role: 'admin' }, '', { algorithm: 'none' });
    const res = await request(app).get('/me').set('Authorization', `Bearer ${unsigned}`);
    expect(res.status).toBe(401);
  });

  it('accepts a valid token and exposes only id and role', async () => {
    const token = signAccessToken({ sub: 'U005', role: 'hiring_manager' });
    const res = await request(app).get('/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 'U005', role: 'hiring_manager' });
  });

  it('echoes a request id header', async () => {
    const res = await request(app).get('/me');
    expect(res.headers['x-request-id']).toBeTruthy();
  });
});
