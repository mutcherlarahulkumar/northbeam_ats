import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { closePool, ownerPool, query } from '../db/db.js';
import type { UserRole } from '../model/auth.model.js';
import { runPipeline } from '../pipeline/pipeline.js';
import { seedUsers } from '../pipeline/seed-users.js';
import { signAccessToken } from '../utils/jwt.js';

// People directory access control. Expected answers come from Silver through the owner connection, independently of
// Gold, the RLS policies and gold.visible_staff_ids(), so a bug in those cannot make a test agree with itself.
const dataDir = fileURLToPath(new URL('../../../data/raw/', import.meta.url));

type User = { userId: string; role: UserRole };
type Req = { req_id: string; hiring_manager_id: string; recruiter_id: string };

let app: ReturnType<typeof createApp>;
let users: User[] = [];
let reqs: Req[] = [];
/** candidate_id -> req_ids of that candidate record's applications (valid requisitions only). */
const reqsByCandidate = new Map<string, string[]>();
/** candidate_id -> person_key. */
const personOf = new Map<string, string>();

const bearer = (u: User) => `Bearer ${signAccessToken({ sub: u.userId, role: u.role })}`;
const userById = (id: string) => users.find((u) => u.userId === id)!;

function visibleReqs(u: User): Set<string> {
  return new Set(
    reqs
      .filter((r) =>
        u.role === 'admin' ||
        (u.role === 'hiring_manager' && r.hiring_manager_id === u.userId) ||
        (u.role === 'recruiter' && r.recruiter_id === u.userId))
      .map((r) => r.req_id),
  );
}

function visibleStaff(u: User): Set<string> {
  if (u.role === 'admin') return new Set(users.map((x) => x.userId));
  const mine = visibleReqs(u);
  const ids = new Set([u.userId]);
  for (const r of reqs.filter((x) => mine.has(x.req_id))) {
    ids.add(r.hiring_manager_id);
    ids.add(r.recruiter_id);
  }
  return ids;
}

function visibleCandidateIds(u: User): Set<string> {
  if (u.role === 'admin') return new Set(personOf.keys());
  const mine = visibleReqs(u);
  return new Set([...reqsByCandidate].filter(([, rs]) => rs.some((r) => mine.has(r))).map(([id]) => id));
}

function visiblePeopleCount(u: User): number {
  return new Set([...visibleCandidateIds(u)].map((id) => personOf.get(id))).size;
}

/** Fails on anything that looks like contact data or an internal surrogate key, at any depth. */
function expectNoSensitiveFields(body: unknown): void {
  const text = JSON.stringify(body);
  expect(text).not.toMatch(/"[^"]*(_sk|Sk|email|phone|personKey|person_key)[^"]*":/i);
  expect(text).not.toMatch(/@[a-z0-9-]+\.[a-z]/i);
}

describe('people directory', () => {
  beforeAll(async () => {
    app = createApp();
    await runPipeline(dataDir);
    await seedUsers();
    users = await query<User>('SELECT user_id AS "userId", role FROM silver.users ORDER BY user_id', [], ownerPool);
    reqs = await query<Req>('SELECT req_id, hiring_manager_id, recruiter_id FROM silver.requisitions', [], ownerPool);
    const candidates = await query<{ candidate_id: string; person_key: string }>(
      'SELECT candidate_id, person_key FROM silver.candidates',
      [],
      ownerPool,
    );
    for (const c of candidates) {
      personOf.set(c.candidate_id, c.person_key);
      reqsByCandidate.set(c.candidate_id, []);
    }
    const apps = await query<{ candidate_id: string; req_id: string }>(
      'SELECT candidate_id, req_id FROM silver.applications WHERE is_req_valid',
      [],
      ownerPool,
    );
    for (const a of apps) reqsByCandidate.get(a.candidate_id)!.push(a.req_id);
  }, 120_000);

  afterAll(async () => {
    await closePool();
  });

  it.each(['/api/candidates', '/api/candidates/C0001', '/api/staff', '/api/staff/U005', '/api/staff/U005/applications'])(
    '%s needs a token',
    async (path) => {
      expect((await request(app).get(path)).status).toBe(401);
    },
  );

  describe('staff', () => {
    it('lists exactly the visible staff for every user', async () => {
      for (const u of users) {
        const res = await request(app).get('/api/staff').set('Authorization', bearer(u));
        expect(res.status, u.userId).toBe(200);
        expect(new Set(res.body.items.map((s: { userId: string }) => s.userId)), u.userId).toEqual(visibleStaff(u));
        expectNoSensitiveFields(res.body);
      }
    });

    it('filters by role for an admin, and a role filter never widens a hiring manager\'s list', async () => {
      const admin = userById('U013');
      const recruiters = await request(app).get('/api/staff?role=recruiter').set('Authorization', bearer(admin));
      expect(recruiters.body.items).toHaveLength(users.filter((u) => u.role === 'recruiter').length);
      expect(recruiters.body.items.every((s: { role: string }) => s.role === 'recruiter')).toBe(true);

      const admins = await request(app).get('/api/staff?role=admin').set('Authorization', bearer(userById('U005')));
      expect(admins.body.items).toEqual([]);
      expect((await request(app).get('/api/staff?role=boss').set('Authorization', bearer(admin))).status).toBe(400);
    });

    it('answers 404 for every staff profile outside the user\'s scope, and 200 inside it', async () => {
      const notFound = (await request(app).get('/api/staff/U999').set('Authorization', bearer(userById('U013')))).body;
      for (const viewer of users) {
        const allowed = visibleStaff(viewer);
        for (const target of users) {
          const res = await request(app).get(`/api/staff/${target.userId}`).set('Authorization', bearer(viewer));
          const apps = await request(app)
            .get(`/api/staff/${target.userId}/applications?pageSize=1`)
            .set('Authorization', bearer(viewer));
          const expected = allowed.has(target.userId) ? 200 : 404;
          expect(res.status, `${viewer.userId} -> ${target.userId}`).toBe(expected);
          expect(apps.status, `${viewer.userId} -> ${target.userId} applications`).toBe(expected);
          if (expected === 404) expect(res.body).toEqual(notFound);
        }
      }
    }, 120_000);

    it('shows on a staff profile only the requisitions both they own and the viewer can see', async () => {
      for (const viewer of users) {
        const mine = visibleReqs(viewer);
        for (const targetId of visibleStaff(viewer)) {
          const res = await request(app).get(`/api/staff/${targetId}`).set('Authorization', bearer(viewer));
          const expected = reqs
            .filter((r) => mine.has(r.req_id) && (r.hiring_manager_id === targetId || r.recruiter_id === targetId))
            .map((r) => r.req_id)
            .sort();
          expect(res.body.requisitions.map((r: { reqId: string }) => r.reqId), `${viewer.userId} -> ${targetId}`).toEqual(expected);
        }
      }
    });

    it('lists a staff member\'s applications only on requisitions the viewer can see', async () => {
      const manager = userById('U005');
      const recruiterId = reqs.find((r) => r.hiring_manager_id === 'U005')!.recruiter_id;
      const res = await request(app)
        .get(`/api/staff/${recruiterId}/applications?pageSize=50`)
        .set('Authorization', bearer(manager));
      expect(res.status).toBe(200);
      const mine = visibleReqs(manager);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(res.body.items.every((a: { reqId: string }) => mine.has(a.reqId))).toBe(true);
      expectNoSensitiveFields(res.body);

      const [row] = await query<{ n: number }>(
        `SELECT count(*)::int AS n FROM silver.applications a JOIN silver.requisitions r USING (req_id)
         WHERE r.recruiter_id = $1 AND a.is_req_valid`,
        [recruiterId],
        ownerPool,
      );
      const asAdmin = await request(app).get(`/api/staff/${recruiterId}/applications`).set('Authorization', bearer(userById('U013')));
      expect(asAdmin.body.total).toBe(row!.n);
    });
  });

  describe('candidates', () => {
    it('lists exactly the visible people for every user', async () => {
      for (const u of users) {
        const res = await request(app).get('/api/candidates?pageSize=1').set('Authorization', bearer(u));
        expect(res.status, u.userId).toBe(200);
        expect(res.body.total, u.userId).toBe(visiblePeopleCount(u));
      }
      const admin = await request(app).get('/api/candidates?pageSize=1').set('Authorization', bearer(userById('U013')));
      expect(admin.body.total).toBe(560);
    });

    it('answers 404 for every candidate record outside the user\'s scope, and 200 inside it', async () => {
      const notFound = await request(app).get('/api/candidates/C99999').set('Authorization', bearer(userById('U013')));
      expect(notFound.status).toBe(404);
      for (const viewer of [userById('U005'), userById('U003'), userById('U013')]) {
        const allowed = visibleCandidateIds(viewer);
        for (const candidateId of personOf.keys()) {
          const res = await request(app).get(`/api/candidates/${candidateId}`).set('Authorization', bearer(viewer));
          expect(res.status, `${viewer.userId} -> ${candidateId}`).toBe(allowed.has(candidateId) ? 200 : 404);
          if (res.status === 404) expect(res.body).toEqual(notFound.body);
        }
      }
    }, 120_000);

    it('shows a hiring manager only the applications on their own requisitions, even for a shared candidate', async () => {
      const manager = userById('U005');
      const mine = visibleReqs(manager);
      // A person with applications both on and off U005's requisitions.
      const shared = [...personOf.keys()].find((id) => {
        const personReqs = [...personOf].filter(([, p]) => p === personOf.get(id)).flatMap(([cid]) => reqsByCandidate.get(cid)!);
        return reqsByCandidate.get(id)!.some((r) => mine.has(r)) && personReqs.some((r) => !mine.has(r));
      });
      expect(shared).toBeDefined();

      const asManager = await request(app).get(`/api/candidates/${shared}`).set('Authorization', bearer(manager));
      const asAdmin = await request(app).get(`/api/candidates/${shared}`).set('Authorization', bearer(userById('U013')));
      expect(asManager.status).toBe(200);
      expect(asManager.body.applications.every((a: { reqId: string }) => mine.has(a.reqId))).toBe(true);
      expect(asAdmin.body.applications.length).toBeGreaterThan(asManager.body.applications.length);
      expectNoSensitiveFields(asManager.body);
      expectNoSensitiveFields(asAdmin.body);
    });

    it('filters by stage and by name, treating % and _ as plain characters', async () => {
      const auth = bearer(userById('U013'));
      const hired = await request(app).get('/api/candidates?stage=Hired&pageSize=50').set('Authorization', auth);
      expect(hired.body.total).toBeGreaterThan(0);
      expect(hired.body.items.every((c: { currentStages: string[] }) => c.currentStages.includes('Hired'))).toBe(true);

      const first = (await request(app).get('/api/candidates?pageSize=1').set('Authorization', auth)).body.items[0];
      const byName = await request(app)
        .get(`/api/candidates?q=${encodeURIComponent(first.name.toUpperCase())}`)
        .set('Authorization', auth);
      expect(byName.body.items.map((c: { candidateId: string }) => c.candidateId)).toContain(first.candidateId);

      expect((await request(app).get('/api/candidates?q=%25').set('Authorization', auth)).body.total).toBe(0);
      expect((await request(app).get('/api/candidates?q=_').set('Authorization', auth)).body.total).toBe(0);
      expect((await request(app).get('/api/candidates?stage=Lunch').set('Authorization', auth)).status).toBe(400);
      expect((await request(app).get('/api/candidates?pageSize=51').set('Authorization', auth)).status).toBe(400);
    });

    it('ignores query parameters that try to widen a hiring manager\'s scope', async () => {
      const auth = bearer(userById('U005'));
      const plain = await request(app).get('/api/candidates?pageSize=1').set('Authorization', auth);
      const edited = await request(app)
        .get('/api/candidates?pageSize=1&hiring_manager_id=U010&user_id=U013&role=admin')
        .set('Authorization', auth);
      expect(edited.body.total).toBe(plain.body.total);
    });
  });

  describe('requisition applications by stage', () => {
    it('narrows to the requested stage and links each row to its candidate', async () => {
      const auth = bearer(userById('U005'));
      const list = await request(app).get('/api/requisitions').set('Authorization', auth);
      const counts = list.body.items.find((r: { reqId: string }) => r.reqId === 'REQ-1003').stageCounts;
      const rejected = await request(app)
        .get('/api/requisitions/REQ-1003/applications?stage=Rejected&pageSize=50')
        .set('Authorization', auth);
      expect(rejected.body.items.every((a: { currentStage: string }) => a.currentStage === 'Rejected')).toBe(true);
      expect(rejected.body.total).toBe(counts.rejected);
      for (const a of rejected.body.items as { candidateId: string }[]) {
        expect((await request(app).get(`/api/candidates/${a.candidateId}`).set('Authorization', auth)).status).toBe(200);
      }
    });
  });
});
