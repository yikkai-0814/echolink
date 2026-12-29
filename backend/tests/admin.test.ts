/**
 * User management (Proposal Module 4, admin only) through the API.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, adminToken, bearer, staffToken } from './helpers';
import { HttpError } from '../src/middleware/errorHandler';
import { setStorageForTests } from '../src/services/storage/mediaStorage';

let admin: string;
const email = 'new.teacher@echolink.test';
let newTeacherId: string;
let studentId: string;

const asAdmin = {
  post: (p: string, b?: object) => request(app).post(p).set(bearer(admin)).send(b),
  patch: (p: string, b: object) => request(app).patch(p).set(bearer(admin)).send(b),
};

beforeAll(async () => {
  admin = await adminToken();
});

describe('teacher accounts', () => {
  it('creates a teacher who can then log in', async () => {
    const res = await asAdmin.post('/api/admin/teachers', { name: 'Cikgu Baru', email, password: 'baru12345' });
    expect(res.status).toBe(201);
    newTeacherId = res.body.id;
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(await staffToken(email, 'baru12345')).toBeTruthy();
  });

  it('refuses a duplicate email (409) and a short password (400)', async () => {
    expect((await asAdmin.post('/api/admin/teachers', { name: 'X', email, password: 'baru12345' })).status).toBe(409);
    expect((await asAdmin.post('/api/admin/teachers', { name: 'X', email: 'x@echolink.test', password: 'short' })).status).toBe(400);
  });

  it('a new teacher starts with no students', async () => {
    const token = await staffToken(email, 'baru12345');
    expect((await request(app).get('/api/students').set(bearer(token))).body).toEqual([]);
  });

  it('deactivating locks the teacher out at once; reactivating lets them back in', async () => {
    const token = await staffToken(email, 'baru12345');
    expect((await asAdmin.patch(`/api/admin/teachers/${newTeacherId}`, { active: false })).body.active).toBe(false);
    expect((await request(app).get('/api/students').set(bearer(token))).status).toBe(401);
    expect((await request(app).post('/api/auth/login').send({ email, password: 'baru12345' })).status).toBe(401);
    await asAdmin.patch(`/api/admin/teachers/${newTeacherId}`, { active: true });
    expect((await request(app).get('/api/students').set(bearer(token))).status).toBe(200);
  });

  it('resets a password', async () => {
    await asAdmin.patch(`/api/admin/teachers/${newTeacherId}`, { password: 'another123' });
    expect((await request(app).post('/api/auth/login').send({ email, password: 'baru12345' })).status).toBe(401);
    expect(await staffToken(email, 'another123')).toBeTruthy();
  });

  it('only changes teacher accounts (a student id gives 404)', async () => {
    const avatars = await request(app).get('/api/auth/avatars');
    expect((await asAdmin.patch(`/api/admin/teachers/${avatars.body[0].id}`, { active: false })).status).toBe(404);
  });
});

describe('students', () => {
  it('enrols a student for a teacher; they appear on picture login and in that teacher’s list', async () => {
    const res = await request(app)
      .post('/api/admin/students')
      .set(bearer(admin))
      .field('name', 'Mei Ling')
      .field('teacherId', newTeacherId)
      .attach('photo', Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]), 'mei.jpg');
    expect(res.status).toBe(201);
    studentId = res.body.id;
    expect(res.body.avatarUrl).toMatch(/\.jpg$/);

    const avatars = (await request(app).get('/api/auth/avatars')).body;
    expect(avatars.map((a: { firstName: string }) => a.firstName)).toContain('Mei');

    const token = await staffToken(email, 'another123');
    const mine = (await request(app).get('/api/students').set(bearer(token))).body;
    expect(mine.map((s: { id: string }) => s.id)).toEqual([studentId]);
  });

  it('gives a child without a photo an animal, and the profile has default settings', async () => {
    const res = await asAdmin.post('/api/admin/students', { name: 'Ravi' });
    expect(res.status).toBe(201);
    expect(res.body.avatarUrl).toBeNull();
    expect(res.body.avatarAnimal).toBeTruthy();
    const child = (await request(app).post('/api/auth/child-login').send({ studentId: res.body.id })).body.token;
    const bundle = (await request(app).get('/api/me/bundle').set(bearer(child))).body;
    expect(bundle.settings).toMatchObject({ matchingChoices: 0, learnLevel: 1, numbersLevel: 1, showWord: 'after', boardGrid: '2x2', labelsOn: true, masteryThreshold: 0.8 });
    expect(bundle.units).toEqual([]);
  });

  it('moves a student to another teacher', async () => {
    const aina = (await request(app).get('/api/admin/teachers').set(bearer(admin))).body.find((t: { email: string }) => t.email === 'teacher@echolink.test');
    expect((await asAdmin.patch(`/api/admin/students/${studentId}`, { teacherId: aina.id })).status).toBe(200);
    const token = await staffToken(email, 'another123');
    expect((await request(app).get(`/api/students/${studentId}`).set(bearer(token))).status).toBe(404);
  });

  it('refuses to assign a deactivated or non-teacher account', async () => {
    await asAdmin.patch(`/api/admin/teachers/${newTeacherId}`, { active: false });
    expect((await asAdmin.patch(`/api/admin/students/${studentId}`, { teacherId: newTeacherId })).status).toBe(400);
    expect((await asAdmin.patch(`/api/admin/students/${studentId}`, { teacherId: studentId })).status).toBe(400);
    await asAdmin.patch(`/api/admin/teachers/${newTeacherId}`, { active: true });
  });

  it('deactivating a student removes them from picture login and blocks their tablet', async () => {
    const child = (await request(app).post('/api/auth/child-login').send({ studentId })).body.token;
    await asAdmin.patch(`/api/admin/students/${studentId}`, { active: false });
    const avatars = (await request(app).get('/api/auth/avatars')).body;
    expect(avatars.map((a: { id: string }) => a.id)).not.toContain(studentId);
    expect((await request(app).get('/api/me/bundle').set(bearer(child))).status).toBe(401);
  });

  it('uses the animal the admin chose, also when another child has it; an unknown one is refused', async () => {
    const res = await asAdmin.post('/api/admin/students', { name: 'Hana', avatarAnimal: 'cat' });
    expect(res.body).toMatchObject({ avatarAnimal: 'cat', avatarUrl: null });
    expect((await asAdmin.post('/api/admin/students', { name: 'Hana', avatarAnimal: 'dragon' })).status).toBe(400);
  });

  describe('when the picture storage does not work', () => {
    beforeAll(() =>
      setStorageForTests({
        owns: () => false,
        remove: async () => {},
        save: async () => {
          throw new HttpError(502, 'The file could not be stored. Please try again.');
        },
      }),
    );
    afterAll(() => setStorageForTests(null));

    it('a student without a photo is still enrolled', async () => {
      const res = await asAdmin.post('/api/admin/students', { name: 'Omar' });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ avatarUrl: null, photoSaved: true });
    });

    it('a student with a photo is enrolled with an animal, and the admin is told', async () => {
      const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
      const res = await request(app).post('/api/admin/students').set(bearer(admin)).field('name', 'Zara').field('avatarAnimal', 'owl').attach('photo', jpg, 'z.jpg');
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ avatarUrl: null, avatarAnimal: 'owl', photoSaved: false });
    });
  });
});

describe('staff change their own password', () => {
  const email = 'own.password@echolink.test';
  const change = (token: string, currentPassword: string, newPassword: string) =>
    request(app).post('/api/auth/password').set(bearer(token)).send({ currentPassword, newPassword });
  const login = async (password: string) => (await request(app).post('/api/auth/login').send({ email, password })).status;

  it('the new password works at once and the old one stops working', async () => {
    await asAdmin.post('/api/admin/teachers', { name: 'Own Password', email, password: 'first-password' });
    const token = (await request(app).post('/api/auth/login').send({ email, password: 'first-password' })).body.token;
    expect((await change(token, 'first-password', 'second-password')).status).toBe(204);
    expect(await login('second-password')).toBe(200);
    expect(await login('first-password')).toBe(401);
  });

  it('needs the current password and at least 12 characters, and otherwise changes nothing', async () => {
    const token = (await request(app).post('/api/auth/login').send({ email, password: 'second-password' })).body.token;
    expect((await change(token, 'not-the-password', 'third-password')).status).toBe(400);
    expect((await change(token, 'second-password', 'short')).status).toBe(400);
    expect(await login('second-password')).toBe(200);
  });

  it('is refused without a login (401) and for a child (403)', async () => {
    const body = { currentPassword: 'x', newPassword: 'long-enough-password' };
    expect((await request(app).post('/api/auth/password').send(body)).status).toBe(401);
    const adam = ((await request(app).get('/api/auth/avatars')).body as Array<{ id: string }>)[0];
    const child = (await request(app).post('/api/auth/child-login').send({ studentId: adam.id })).body.token;
    expect((await request(app).post('/api/auth/password').set(bearer(child)).send(body)).status).toBe(403);
  });
});

describe('avatar animals (stay with the child)', () => {
  it('seeded children have the animal from the seed data, so it is the same after every reset', async () => {
    const avatars = (await request(app).get('/api/auth/avatars')).body as Array<{ firstName: string; avatarAnimal: string | null }>;
    expect(avatars.find((a) => a.firstName === 'Adam')?.avatarAnimal).toBe('cat');
    expect(avatars.find((a) => a.firstName === 'Siti')?.avatarAnimal).toBe('dog');
  });

  it('a newly enrolled child gets an animal no other child has yet, stored with them', async () => {
    const before = (await request(app).get('/api/auth/avatars')).body as Array<{ avatarAnimal: string | null }>;
    const taken = new Set(before.map((a) => a.avatarAnimal));
    const res = await asAdmin.post('/api/admin/students', { name: 'Lina' });
    expect(res.status).toBe(201);
    expect(res.body.avatarAnimal).toBeTruthy();
    expect(taken.has(res.body.avatarAnimal)).toBe(false);
    // The same animal everywhere the child is shown.
    const again = (await request(app).get(`/api/students/${res.body.id}`).set(bearer(admin))).body;
    expect(again.avatarAnimal).toBe(res.body.avatarAnimal);
  });
});
