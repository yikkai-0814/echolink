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
const TEACHER_ENDPOINTS: Array<[method: 'get' | 'post' | 'patch' | 'put', path: string]> = [
  ['get', '/api/students'],
  ['get', '/api/students/:id'],
  ['get', '/api/mastery/suggestions'],
  ['post', '/api/mastery/suggestions/:id/approve'],
  ['post', '/api/mastery/suggestions/:id/reject'],
];

/** Endpoints only admins may call. */
const ADMIN_ENDPOINTS: Array<[method: 'get' | 'post' | 'patch' | 'put', path: string]> = [['get', '/api/admin/teachers']];

/** Child-only endpoints (the child's own data, identified by the token). */
const CHILD_ENDPOINTS: Array<[method: 'get' | 'post' | 'patch' | 'put', path: string]> = [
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

  it('only exposes first name and photo on the picture login screen', async () => {
    const res = await request(app).get('/api/auth/avatars');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body[0]).sort()).toEqual(['avatarUrl', 'firstName', 'id']);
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

  it('allows an admin', async () => {
    expect((await call(method, path).set(bearer(admin))).status).toBe(200);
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
