/**
 * Security & Privacy tests (Proposal Section 2):
 * - every protected route rejects anonymous calls (401)
 * - a CHILD token is rejected on every teacher/admin endpoint (403)
 * - a teacher only sees their own students (other students = 404)
 * - deactivated accounts are locked out immediately (401)
 *
 * When a later phase adds endpoints, add them to the lists below.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db';
import { app, adminToken, bearer, childToken, staffToken, teacherToken } from './helpers';

let adamId: string;
let child: string;
let teacher: string;
let admin: string;

/** Endpoints only teachers and admins may call. `:id` is replaced with Adam's id. */
type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';

const TEACHER_ENDPOINTS: Array<[method: Method, path: string]> = [
  ['get', '/api/students'],
  ['get', '/api/students/:id'],
  ['patch', '/api/students/:id/settings'],
  ['put', '/api/students/:id/levels'],
  ['put', '/api/students/:id/units'],
  ['get', '/api/students/:id/progress'],
  ['get', '/api/students/:id/board-cards'],
  ['post', '/api/students/:id/board-cards'],
  ['delete', '/api/students/:id/board-cards/x'],
  ['get', '/api/mastery/suggestions'],
  ['post', '/api/mastery/suggestions/:id/approve'],
  ['post', '/api/mastery/suggestions/:id/reject'],
  ['get', '/api/levels/suggestions'],
  ['post', '/api/levels/suggestions/:id/approve'],
  ['post', '/api/levels/suggestions/:id/reject'],
  ['get', '/api/content/library'],
  ['post', '/api/content/units'],
  ['post', '/api/content/cards'],
  ['patch', '/api/content/cards/:id'],
  ['delete', '/api/content/cards/:id'],
  ['put', '/api/content/cards/:id/audio'],
  ['post', '/api/content/folders'],
  ['delete', '/api/content/folders/x'],
];

/** Endpoints only admins may call. */
const ADMIN_ENDPOINTS: Array<[method: Method, path: string]> = [
  ['get', '/api/admin/teachers'],
  ['post', '/api/admin/teachers'],
  ['patch', '/api/admin/teachers/:id'],
  ['post', '/api/admin/students'],
  ['patch', '/api/admin/students/:id'],
];

/** Child-only endpoints (the child's own data, identified by the token). */
const CHILD_ENDPOINTS: Array<[method: Method, path: string]> = [
  ['get', '/api/me/bundle'],
  ['post', '/api/sync'],
];

const call = (method: string, path: string) =>
  (request(app) as unknown as Record<string, (p: string) => request.Test>)[method](path.replace(':id', adamId));

beforeAll(async () => {
  const c = await childToken('Adam');
  adamId = c.id;
  child = c.token;
  teacher = await teacherToken();
  admin = await adminToken();
});

describe('authentication', () => {
  it('rejects a wrong password with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'teacher@echolink.test', password: 'nope' });
    expect(res.status).toBe(401);
  });

  it('rejects picture login for a non-child account', async () => {
    const t = await prisma.user.findUnique({ where: { email: 'teacher@echolink.test' } });
    const res = await request(app).post('/api/auth/child-login').send({ studentId: t!.id });
    expect(res.status).toBe(401);
  });

  it('only exposes first name and picture (photo or animal) on the picture login screen', async () => {
    const res = await request(app).get('/api/auth/avatars');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body[0]).sort()).toEqual(['avatarAnimal', 'avatarUrl', 'firstName', 'id']);
  });

  it('rejects a tampered token with 401', async () => {
    const res = await request(app).get('/api/students').set(bearer(teacher + 'x'));
    expect(res.status).toBe(401);
  });
});

describe.each([...TEACHER_ENDPOINTS, ...ADMIN_ENDPOINTS])('%s %s', (method, path) => {
  it('returns 401 without a token', async () => {
    expect((await call(method, path)).status).toBe(401);
  });

  it('returns 403 for a child token', async () => {
    expect((await call(method, path).set(bearer(child))).status).toBe(403);
  });
});

describe.each(ADMIN_ENDPOINTS)('admin-only %s %s', (method, path) => {
  it('returns 403 for a teacher token', async () => {
    expect((await call(method, path).set(bearer(teacher))).status).toBe(403);
  });

  it('lets an admin past the role check (never 401/403)', async () => {
    // Writes are sent with an empty body here, so they stop at validation
    // (400) or lookup (404). That still proves the role check let them in.
    const status = (await call(method, path).set(bearer(admin))).status;
    expect(status).not.toBe(401);
    expect(status).not.toBe(403);
    if (method === 'get') expect(status).toBe(200);
  });
});

describe.each(CHILD_ENDPOINTS)('child-only %s %s', (method, path) => {
  it('returns 401 without a token', async () => {
    expect((await call(method, path)).status).toBe(401);
  });

  it('returns 403 for a teacher token', async () => {
    expect((await call(method, path).set(bearer(teacher))).status).toBe(403);
  });

  it('returns 403 for an admin token', async () => {
    expect((await call(method, path).set(bearer(admin))).status).toBe(403);
  });
});

describe('child bundle', () => {
  it("returns only the logged-in child's own data", async () => {
    const res = await request(app).get('/api/me/bundle').set(bearer(child));
    expect(res.status).toBe(200);
    expect(res.body.student.id).toBe(adamId);
    expect(res.body.units.map((u: { key: string }) => u.key)).toEqual(['fruit']);
  });
});

describe('teachers only see their own students', () => {
  let otherTeacher: string;

  beforeAll(async () => {
    await prisma.user.upsert({
      where: { email: 'other.teacher@echolink.test' },
      update: { active: true },
      create: {
        role: 'TEACHER',
        name: 'Cikgu Other',
        email: 'other.teacher@echolink.test',
        passwordHash: await bcrypt.hash('other123', 4),
      },
    });
    otherTeacher = await staffToken('other.teacher@echolink.test', 'other123');
  });

  it("lets Adam's teacher open his profile", async () => {
    const res = await request(app).get(`/api/students/${adamId}`).set(bearer(teacher));
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Adam');
  });

  it("returns 404 when another teacher opens Adam's profile", async () => {
    const res = await request(app).get(`/api/students/${adamId}`).set(bearer(otherTeacher));
    expect(res.status).toBe(404);
  });

  it("does not list Adam for another teacher", async () => {
    const res = await request(app).get('/api/students').set(bearer(otherTeacher));
    expect(res.status).toBe(200);
    expect(res.body.map((s: { id: string }) => s.id)).not.toContain(adamId);
  });

  it.each(TEACHER_ENDPOINTS.filter(([, path]) => path.startsWith('/api/students/:id')))(
    "another teacher gets 404 on %s %s for Adam (can't read or change him)",
    async (method, path) => {
      const body = method === 'patch' ? { volume: 0.1 } : method === 'put' ? { unitIds: [] } : {};
      const res = await call(method, path).set(bearer(otherTeacher)).send(body);
      expect(res.status).toBe(404);
    },
  );

  it("leaves Adam's settings unchanged after another teacher's attempt", async () => {
    const p = await prisma.studentProfile.findUniqueOrThrow({ where: { userId: adamId } });
    expect(p.volume).toBe(0.3);
  });

  it('lets an admin open any student', async () => {
    const res = await request(app).get(`/api/students/${adamId}`).set(bearer(admin));
    expect(res.status).toBe(200);
  });

  it('locks out a deactivated teacher even with a valid token (401)', async () => {
    await prisma.user.update({ where: { email: 'other.teacher@echolink.test' }, data: { active: false } });
    const res = await request(app).get('/api/students').set(bearer(otherTeacher));
    expect(res.status).toBe(401);
    await prisma.user.update({ where: { email: 'other.teacher@echolink.test' }, data: { active: true } });
  });
});
