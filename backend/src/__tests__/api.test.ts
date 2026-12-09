import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { closePool } from '../db/db.js';
import { reconcile } from '../pipeline/controls.js';
import { runPipeline } from '../pipeline/pipeline.js';
import { seedUsers } from '../pipeline/seed-users.js';
import type { AuthUser } from '../model/auth.model.js';
import { signAccessToken } from '../utils/jwt.js';

// Needs the local test database (northbeam_test, see vitest.config.ts) with migrations applied.
const dataDir = fileURLToPath(new URL('../../../data/raw/', import.meta.url));

const bearer = (sub: string, role: AuthUser['role']) => `Bearer ${signAccessToken({ sub, role })}`;
let ADMIN: string;
let MANAGER: string; // U005: REQ-1003, REQ-1010, REQ-1024
let RECRUITER: string;

/** Fails on anything that looks like personal contact data or an internal surrogate key, at any depth. */
function expectNoSensitiveFields(body: unknown): void {
  const text = JSON.stringify(body);
  expect(text).not.toMatch(/"[^"]*(_sk|Sk|email|phone)[^"]*":/i);
  expect(text).not.toMatch(/@[a-z0-9-]+\.[a-z]/i);
}

describe('read API', () => {
  const app = createApp();

  beforeAll(async () => {
    await runPipeline(dataDir);
    await seedUsers();
    ADMIN = bearer('U013', 'admin');
    MANAGER = bearer('U005', 'hiring_manager');
    RECRUITER = bearer('U003', 'recruiter');
  }, 120_000);

  afterAll(async () => {
    await closePool();
  });

  describe('authentication', () => {
    it.each(['/api/metrics', '/api/metrics/summary', '/api/requisitions', '/api/requisitions/REQ-1003/applications'])(
      '%s needs a valid token',
      async (path) => {
        expect((await request(app).get(path)).status).toBe(401);
        const forged = jwt.sign({ sub: 'U013', role: 'admin' }, 'a-different-secret-that-is-long-enough!!');
        expect((await request(app).get(path).set('Authorization', `Bearer ${forged}`)).status).toBe(401);
      },
    );
  });

  describe('GET /api/metrics', () => {
    it('lists the metric catalog', async () => {
      const res = await request(app).get('/api/metrics').set('Authorization', MANAGER);
      expect(res.status).toBe(200);
      expect(res.body.items.map((m: { name: string }) => m.name)).toContain('offer_acceptance_rate');
      expect(res.body.items[0]).toEqual({
        name: expect.any(String),
        description: expect.any(String),
        unit: expect.any(String),
        function: expect.any(String),
      });
    });
  });

  describe('GET /api/metrics/summary', () => {
    it('returns, for an admin, exactly what reconciliation computes', async () => {
      const res = await request(app).get('/api/metrics/summary').set('Authorization', ADMIN);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ from: '2026-01-01', to: '2026-06-30', asOf: '2026-03-31' });
      expect(res.body.tiles).toHaveLength(5);

      const controls = await reconcile();
      const tiles = res.body.tiles as { value: number; display: string }[];
      controls.forEach((c, i) => {
        expect(tiles[i]!.display).toBe(c.display);
        expect(tiles[i]!.value).toBe(Number(c.value));
      });
    });

    it('scopes figures to what a hiring manager may see', async () => {
      const admin = await request(app).get('/api/metrics/summary').set('Authorization', ADMIN);
      const manager = await request(app).get('/api/metrics/summary').set('Authorization', MANAGER);
      expect(manager.status).toBe(200);
      expect(manager.body.tiles[0].value).toBeLessThan(admin.body.tiles[0].value);
    });

    it.each([
      'from=2026-13-01',
      'to=yesterday',
      'asOf=2026-02-30',
      'from=2026-06-30&to=2026-01-01',
    ])('rejects %s with 400', async (qs) => {
      const res = await request(app).get(`/api/metrics/summary?${qs}`).set('Authorization', ADMIN);
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/requisitions', () => {
    it('lists only the hiring manager’s own requisitions, with stage counts', async () => {
      const res = await request(app).get('/api/requisitions').set('Authorization', MANAGER);
      expect(res.status).toBe(200);
      expect(res.body.items.map((r: { reqId: string }) => r.reqId)).toEqual(['REQ-1003', 'REQ-1010', 'REQ-1024']);
      expect(Object.keys(res.body.items[0].stageCounts)).toEqual([
        'applied', 'screen', 'interview', 'offer', 'hired', 'rejected', 'withdrawn',
      ]);
      expectNoSensitiveFields(res.body);
    });

    it('lists the recruiter’s 9 requisitions', async () => {
      const res = await request(app).get('/api/requisitions').set('Authorization', RECRUITER);
      expect(res.body.items).toHaveLength(9);
    });

    it('lists the 26 valid requisitions for an admin, not the Unknown member', async () => {
      const res = await request(app).get('/api/requisitions').set('Authorization', ADMIN);
      expect(res.body.items).toHaveLength(26);
    });

    it.each(['hiring_manager_id=U010', 'req=REQ-1011', 'user_id=U013', 'role=admin'])(
      'ignores ?%s',
      async (qs) => {
        const plain = await request(app).get('/api/requisitions').set('Authorization', MANAGER);
        const edited = await request(app).get(`/api/requisitions?${qs}`).set('Authorization', MANAGER);
        expect(edited.status).toBe(200);
        expect(edited.body).toEqual(plain.body);
      },
    );
  });

  describe('GET /api/requisitions/:reqId/applications', () => {
    it('returns a page of applications with current stage', async () => {
      const res = await request(app).get('/api/requisitions/REQ-1003/applications').set('Authorization', MANAGER);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ page: 1, pageSize: 25, total: expect.any(Number) });
      expect(res.body.items.length).toBe(Math.min(25, res.body.total));
      expect(res.body.items[0]).toEqual({
        applicationId: expect.any(String),
        candidateId: expect.any(String),
        candidateName: expect.any(String),
        reqId: 'REQ-1003',
        requisitionTitle: expect.any(String),
        currentStage: expect.stringMatching(/^(Applied|Screen|Interview|Offer|Hired|Rejected|Withdrawn)$/),
        appliedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/),
      });
      expectNoSensitiveFields(res.body);
    });

    it('pages without overlap and agrees with the stage counts', async () => {
      const list = await request(app).get('/api/requisitions').set('Authorization', MANAGER);
      const counts = list.body.items.find((r: { reqId: string }) => r.reqId === 'REQ-1003').stageCounts;
      const expectedTotal = Object.values(counts as Record<string, number>).reduce((a, b) => a + b, 0);

      const ids: string[] = [];
      for (let page = 1; ; page++) {
        const res = await request(app)
          .get(`/api/requisitions/REQ-1003/applications?page=${page}&pageSize=10`)
          .set('Authorization', MANAGER);
        expect(res.body.total).toBe(expectedTotal);
        if (res.body.items.length === 0) break;
        ids.push(...res.body.items.map((a: { applicationId: string }) => a.applicationId));
      }
      expect(ids).toHaveLength(expectedTotal);
      expect(new Set(ids).size).toBe(expectedTotal);
    });

    it.each(['pageSize=51', 'pageSize=0', 'page=0', 'page=-1', 'page=abc', 'pageSize=2.5'])(
      'rejects %s with 400',
      async (qs) => {
        const res = await request(app)
          .get(`/api/requisitions/REQ-1003/applications?${qs}`)
          .set('Authorization', MANAGER);
        expect(res.status).toBe(400);
      },
    );

    it('accepts pageSize=50', async () => {
      const res = await request(app)
        .get('/api/requisitions/REQ-1003/applications?pageSize=50')
        .set('Authorization', MANAGER);
      expect(res.status).toBe(200);
    });

    it('returns 404 for another manager’s requisition, the same as for one that does not exist', async () => {
      const hidden = await request(app).get('/api/requisitions/REQ-1011/applications').set('Authorization', MANAGER);
      const missing = await request(app).get('/api/requisitions/REQ-9999/applications').set('Authorization', MANAGER);
      expect(hidden.status).toBe(404);
      expect(missing.status).toBe(404);
      expect(hidden.body).toEqual(missing.body);
    });

    it('lets an admin read the requisition the manager could not', async () => {
      const res = await request(app).get('/api/requisitions/REQ-1011/applications').set('Authorization', ADMIN);
      expect(res.status).toBe(200);
      expect(res.body.total).toBeGreaterThan(0);
    });

    it('ignores extra query parameters that try to widen the scope', async () => {
      const res = await request(app)
        .get('/api/requisitions/REQ-1011/applications?hiring_manager_id=U010&user_id=U013')
        .set('Authorization', MANAGER);
      expect(res.status).toBe(404);
    });
  });
});
