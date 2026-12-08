import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { closePool, ownerPool, pool, query, withUserContext } from '../db/db.js';
import { runPipeline } from '../pipeline/pipeline.js';
import { seedUsers } from '../pipeline/seed-users.js';
import { signAccessToken } from '../utils/jwt.js';

// Needs the local test database (northbeam_test, see vitest.config.ts) with migrations applied.
// Database checks here run as the real API role (northbeam_api) through the API pool, exactly as requests do.
const dataDir = fileURLToPath(new URL('../../../data/raw/', import.meta.url));
const DEMO_PASSWORD = 'test-demo-password'; // vitest.config.ts

const RLS_TABLES = ['dim_requisition', 'dim_candidate', 'dim_person', 'fct_application', 'fct_stage_interval', 'fct_offer'];

async function asUser<T extends Record<string, unknown>>(userId: string, sql: string, params: unknown[] = []): Promise<T[]> {
  return withUserContext(userId, async (client) => (await client.query<T>(sql, params)).rows);
}

async function metricAs(userId: string, sql: string): Promise<number> {
  const [row] = await asUser<{ value: string }>(userId, sql);
  return Number(row!.value);
}

async function emailOf(userId: string): Promise<string> {
  const [row] = await query<{ email: string }>('SELECT email FROM gold.dim_user WHERE user_id = $1', [userId], ownerPool);
  return row!.email;
}

describe('authentication and row-level security', () => {
  const app = createApp();

  beforeAll(async () => {
    await runPipeline(dataDir);
    await seedUsers();
  }, 120_000);

  afterAll(async () => {
    await closePool();
  });

  describe('POST /api/auth/login', () => {
    it('returns a token and the user for the right password', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: await emailOf('U005'), password: DEMO_PASSWORD });
      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({ id: 'U005', name: expect.any(String), role: 'hiring_manager' });
      expect(res.body.token).toEqual(expect.any(String));
      expect(Object.keys(res.body).sort()).toEqual(['token', 'user']);
    });

    it('gives the same error for a wrong password and an unknown email', async () => {
      const wrongPassword = await request(app).post('/api/auth/login').send({ email: await emailOf('U005'), password: 'nope-nope' });
      const unknownEmail = await request(app).post('/api/auth/login').send({ email: 'nobody@northbeam.example', password: DEMO_PASSWORD });
      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body).toEqual(unknownEmail.body);
    });

    it('rejects a malformed body with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email' });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/auth/me', () => {
    it('is 401 without a token', async () => {
      expect((await request(app).get('/api/auth/me')).status).toBe(401);
    });

    it('is 401 with a forged token', async () => {
      const forged = jwt.sign({ sub: 'U013', role: 'admin' }, 'a-different-secret-that-is-long-enough!!');
      expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`)).status).toBe(401);
    });

    it('returns the signed-in user', async () => {
      const token = signAccessToken({ sub: 'U003', role: 'recruiter' });
      const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ id: 'U003', name: expect.any(String), role: 'recruiter' });
    });
  });

  describe('row-level security for northbeam_api', () => {
    it('returns 0 rows from every protected table when app.user_id is not set', async () => {
      for (const table of RLS_TABLES) {
        const { rows } = await pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM gold.${table}`);
        expect({ table, n: rows[0]!.n }).toEqual({ table, n: 0 });
      }
    });

    it('cannot read bronze or silver, or write gold', async () => {
      await expect(pool.query('SELECT 1 FROM silver.candidates LIMIT 1')).rejects.toMatchObject({ code: '42501' });
      await expect(pool.query('SELECT 1 FROM bronze.candidates LIMIT 1')).rejects.toMatchObject({ code: '42501' });
      await expect(asUser('U013', "DELETE FROM gold.fct_offer WHERE offer_id = 'O0001'")).rejects.toMatchObject({ code: '42501' });
    });

    it('shows hiring manager U005 only REQ-1003, REQ-1010 and REQ-1024', async () => {
      const rows = await asUser<{ req_id: string }>('U005', 'SELECT req_id FROM gold.dim_requisition ORDER BY req_id');
      expect(rows.map((r) => r.req_id)).toEqual(['REQ-1003', 'REQ-1010', 'REQ-1024']);
    });

    it("hides U010's REQ-1011 and its applications from U005", async () => {
      expect(await asUser('U005', "SELECT 1 FROM gold.dim_requisition WHERE req_id = 'REQ-1011'")).toEqual([]);
      const leaked = await asUser<{ n: number }>(
        'U005',
        `SELECT count(*)::int AS n FROM gold.fct_application a
         WHERE a.req_sk NOT IN (SELECT requisition_sk FROM gold.dim_requisition WHERE req_id IN ('REQ-1003', 'REQ-1010', 'REQ-1024'))`,
      );
      expect(leaked[0]!.n).toBe(0);
    });

    it('shows recruiter U003 exactly the requisitions with recruiter_id U003', async () => {
      const expected = await query<{ req_id: string }>(
        "SELECT req_id FROM gold.dim_requisition WHERE recruiter_id = 'U003' AND is_valid ORDER BY req_id",
        [],
        ownerPool,
      );
      const seen = await asUser<{ req_id: string }>('U003', 'SELECT req_id FROM gold.dim_requisition ORDER BY req_id');
      expect(expected.length).toBe(9);
      expect(seen).toEqual(expected);
    });

    it('shows candidates and people only through a visible application', async () => {
      const [stray] = await asUser<{ n: number }>(
        'U005',
        `SELECT count(*)::int AS n FROM gold.dim_candidate c
         WHERE NOT EXISTS (SELECT 1 FROM gold.fct_application a WHERE a.candidate_sk = c.candidate_sk)`,
      );
      expect(stray!.n).toBe(0);
      expect(await metricAs('U005', 'SELECT value FROM metrics.unique_people()')).toBeLessThan(560);
    });

    it('gives U005 smaller metric totals than admin U013', async () => {
      for (const sql of [
        'SELECT value FROM metrics.unique_people()',
        "SELECT value FROM metrics.total_offered_salary_inr('Engineering')",
        "SELECT value FROM metrics.applications_at_stage('Offer', '2026-03-31')",
      ]) {
        expect({ sql, smaller: (await metricAs('U005', sql)) < (await metricAs('U013', sql)) }).toEqual({ sql, smaller: true });
      }
    });

    it('gives admin the full control totals through the API role', async () => {
      expect(await metricAs('U013', 'SELECT value FROM metrics.unique_people()')).toBe(560);
      expect(await metricAs('U013', "SELECT value FROM metrics.total_offered_salary_inr('Engineering')")).toBe(200_700_000);
    });

    it('shows orphan applications (Unknown requisition) to admins only', async () => {
      const orphans = 'SELECT count(*)::int AS n FROM gold.fct_application WHERE req_sk = -1';
      expect((await asUser<{ n: number }>('U013', orphans))[0]!.n).toBe(23);
      expect((await asUser<{ n: number }>('U014', orphans))[0]!.n).toBe(23);
      for (const userId of ['U001', 'U003', 'U005', 'U010']) {
        expect({ userId, n: (await asUser<{ n: number }>(userId, orphans))[0]!.n }).toEqual({ userId, n: 0 });
      }
    });

    it('shows nothing to a user id that does not exist', async () => {
      expect(await asUser('U999', 'SELECT 1 FROM gold.fct_application LIMIT 1')).toEqual([]);
    });
  });
});
