/**
 * Shared helpers for API tests: log in as each role and get a token.
 */
import request from 'supertest';
import { createApp } from '../src/app';

export const app = createApp();

export async function staffToken(email: string, password: string): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status}`);
  return res.body.token;
}

export async function childToken(firstName: string): Promise<{ token: string; id: string }> {
  const avatars = await request(app).get('/api/auth/avatars');
  const child = avatars.body.find((a: { firstName: string }) => a.firstName === firstName);
  const res = await request(app).post('/api/auth/child-login').send({ studentId: child.id });
  return { token: res.body.token, id: child.id };
}

export const teacherToken = () => staffToken('teacher@echolink.test', 'teacher123');
export const adminToken = () => staffToken('admin@echolink.test', 'admin123');
export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
