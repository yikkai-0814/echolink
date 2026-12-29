/**
 * Deployment pieces (Render, Neon, Cloudinary):
 * - health check, one-origin serving of the built app, production settings
 * - the generated PostgreSQL schema never drifts from the SQLite one
 * - both storage providers behave the same way (Cloudinary with a fake HTTP
 *   client, so tests never call Cloudinary)
 */
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { config, productionProblems } from '../src/config';
import { LocalStorage } from '../src/services/storage/localStorage';
import { CloudinaryStorage, cloudinarySignature } from '../src/services/storage/cloudinaryStorage';
import { DatabaseStorage, FallbackStorage } from '../src/services/storage/databaseStorage';
import { setStorageForTests } from '../src/services/storage/mediaStorage';
import { bearer, teacherToken } from './helpers';
import { POSTGRES_SCHEMA, SQLITE_SCHEMA, toPostgresSchema } from '../scripts/postgres-schema';
import { seedPasswords } from '../src/services/autoSeed';

describe('health check', () => {
  it('is public and says the database is up', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, database: 'up' });
  });
});

describe('one web service: API + built app on one origin', () => {
  const dist = mkdtempSync(join(tmpdir(), 'echolink-dist-'));
  mkdirSync(join(dist, 'assets'));
  writeFileSync(join(dist, 'index.html'), '<!doctype html><title>EchoLink</title>');
  writeFileSync(join(dist, 'sw.js'), 'self.addEventListener("install", () => {});');
  writeFileSync(join(dist, 'assets', 'index-abc123.js'), 'console.log(1)');
  const app = createApp({ serveFrontend: true, frontendDist: dist });

  it('serves the app shell for app routes, never cached', async () => {
    for (const path of ['/', '/child/talk', '/teacher/students/x']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(200);
      expect(res.text).toContain('<title>EchoLink</title>');
      expect(res.headers['cache-control']).toBe('no-cache');
    }
  });

  it('serves the service worker uncached, so app updates reach tablets', async () => {
    const res = await request(app).get('/sw.js');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-cache');
  });

  it('answers 404 for a script of an older version, not the web page', async () => {
    const res = await request(app).get('/assets/charts-old999.js');
    expect(res.status).toBe(404);
    expect(res.headers['cache-control']).toBe('no-cache');
  });

  it('caches hashed assets for a year', async () => {
    const res = await request(app).get('/assets/index-abc123.js');
    expect(res.headers['cache-control']).toContain('max-age=31536000');
  });

  it('keeps API and media errors as they are (no app shell for a wrong API URL)', async () => {
    expect((await request(app).get('/api/nope')).status).toBe(404);
    expect((await request(app).get('/api/nope')).body).toEqual({ error: 'Not found' });
    expect((await request(app).get('/media/images/nope.png')).status).toBe(404);
    expect((await request(app).get('/api/health')).body.ok).toBe(true);
  });

  it('answers malformed JSON with 400, not a server error', async () => {
    const res = await request(app).post('/api/auth/staff/login').set('Content-Type', 'application/json').send('{oops');
    expect(res.status).toBe(400);
  });

  it('refuses to start without a built app', () => {
    expect(() => createApp({ serveFrontend: true, frontendDist: join(dist, 'missing') })).toThrow(/does not exist/);
  });
});

describe('production settings', () => {
  const good = {
    ...config,
    isProduction: true,
    jwtSecret: 'x'.repeat(48),
    storage: 'cloudinary' as const,
    cloudinary: { cloudName: 'demo', apiKey: 'k', apiSecret: 's', folder: 'echolink' },
  };

  it('accepts a complete production configuration', () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://example');
    expect(productionProblems(good)).toEqual([]);
    vi.unstubAllEnvs();
  });

  it('refuses the development JWT secret, a missing database or missing Cloudinary keys', () => {
    vi.stubEnv('DATABASE_URL', '');
    const problems = productionProblems({ ...good, jwtSecret: 'change-me-echolink-dev-secret', cloudinary: { ...good.cloudinary, apiSecret: '' } });
    expect(problems.join(' ')).toMatch(/JWT_SECRET/);
    expect(problems.join(' ')).toMatch(/DATABASE_URL/);
    expect(problems.join(' ')).toMatch(/CLOUDINARY/);
    vi.unstubAllEnvs();
  });

  it('checks nothing outside production', () => {
    expect(productionProblems({ ...good, isProduction: false, jwtSecret: 'short' })).toEqual([]);
  });
});

describe('PostgreSQL schema (production)', () => {
  it('is generated from the SQLite schema and is up to date', () => {
    const expected = toPostgresSchema(readFileSync(SQLITE_SCHEMA, 'utf8'));
    expect(readFileSync(POSTGRES_SCHEMA, 'utf8').replace(/\r\n/g, '\n')).toBe(expected.replace(/\r\n/g, '\n'));
  });

  it('only changes the datasource block', () => {
    const pg = toPostgresSchema('datasource db {\n  provider = "sqlite"\n  url      = env("DATABASE_URL")\n}\n\nmodel A {\n  id String @id\n}\n');
    expect(pg).toContain('provider  = "postgresql"');
    expect(pg).toContain('directUrl = env("DIRECT_URL")');
    expect(pg).toContain('model A {\n  id String @id\n}');
    expect(pg).not.toContain('sqlite');
  });

  it('has a PostgreSQL migration folder of its own', () => {
    expect(existsSync(join(POSTGRES_SCHEMA, '..', 'migrations', 'migration_lock.toml'))).toBe(true);
  });
});

describe('storage: local disk', () => {
  const dir = mkdtempSync(join(tmpdir(), 'echolink-uploads-'));
  const local = new LocalStorage(dir);

  it('saves, owns and removes its own files only', async () => {
    const url = await local.save(Buffer.from('png-bytes'), 'abc', 'png', 'image');
    expect(url).toBe('/media/uploads/abc.png');
    expect(readFileSync(join(dir, 'abc.png'), 'utf8')).toBe('png-bytes');
    expect(local.owns(url)).toBe(true);
    expect(local.owns('/media/images/apple.png')).toBe(false);
    await local.remove(url);
    expect(existsSync(join(dir, 'abc.png'))).toBe(false);
    await expect(local.remove(url)).resolves.toBeUndefined(); // already gone: no error
  });

  it('can never delete outside its folder', async () => {
    writeFileSync(join(dir, '..', 'keep-me.txt'), 'x');
    await local.remove('/media/uploads/../keep-me.txt');
    expect(existsSync(join(dir, '..', 'keep-me.txt'))).toBe(true);
  });
});

describe('storage: Cloudinary (fake HTTP, no real calls)', () => {
  const opts = { cloudName: 'demo', apiKey: 'key123', apiSecret: 'secret456', folder: 'echolink' };
  const NOW = 1_700_000_000_000;

  function fakeCloudinary(responseUrl = 'https://res.cloudinary.com/demo/image/upload/v1/echolink/uploads/abc.png') {
    const calls: Array<{ url: string; fields: Record<string, string> }> = [];
    const http = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const fields: Record<string, string> = {};
      (init!.body as FormData).forEach((v, k) => (fields[k] = typeof v === 'string' ? v : `<file ${(v as File).name}>`));
      calls.push({ url: String(url), fields });
      return new Response(JSON.stringify({ secure_url: responseUrl, result: 'ok' }), { status: 200 });
    });
    return { calls, storage: new CloudinaryStorage(opts, http as unknown as typeof fetch, () => NOW) };
  }

  it('signs like Cloudinary documents it (sorted params + secret, SHA-1)', () => {
    const expected = createHash('sha1').update('public_id=a/b&timestamp=1700000000secret456').digest('hex');
    expect(cloudinarySignature({ timestamp: 1700000000, public_id: 'a/b' }, 'secret456')).toBe(expected);
  });

  it('uploads a picture as an image with a server-chosen public id, never sending the secret', async () => {
    const { calls, storage } = fakeCloudinary();
    const url = await storage.save(Buffer.from('png'), 'abc', 'png', 'image');
    expect(url).toBe('https://res.cloudinary.com/demo/image/upload/v1/echolink/uploads/abc.png');
    expect(calls[0].url).toBe('https://api.cloudinary.com/v1_1/demo/image/upload');
    expect(calls[0].fields).toMatchObject({ public_id: 'echolink/uploads/abc', timestamp: '1700000000', api_key: 'key123', file: '<file abc.png>' });
    expect(calls[0].fields.signature).toBe(cloudinarySignature({ public_id: 'echolink/uploads/abc', timestamp: 1700000000 }, 'secret456'));
    expect(JSON.stringify(calls[0].fields)).not.toContain('secret456');
  });

  it('stores recordings as video resources and the generated SVG as a raw file', async () => {
    const { calls, storage } = fakeCloudinary();
    await storage.save(Buffer.from('webm'), 'rec', 'webm', 'audio');
    await storage.save(Buffer.from('<svg/>'), 'av', 'svg', 'generated-svg');
    expect(calls[0].url).toBe('https://api.cloudinary.com/v1_1/demo/video/upload');
    expect(calls[1].url).toBe('https://api.cloudinary.com/v1_1/demo/raw/upload');
    expect(calls[1].fields.public_id).toBe('echolink/uploads/av.svg');
  });

  it('deletes by public id and resource type read from the URL', async () => {
    const { calls, storage } = fakeCloudinary();
    await storage.remove('https://res.cloudinary.com/demo/video/upload/v17/echolink/uploads/rec.webm');
    expect(calls[0].url).toBe('https://api.cloudinary.com/v1_1/demo/video/destroy');
    expect(calls[0].fields.public_id).toBe('echolink/uploads/rec');
  });

  it('never touches files it did not store', async () => {
    const { calls, storage } = fakeCloudinary();
    await storage.remove('/media/images/apple.png');
    await storage.remove('https://res.cloudinary.com/someone-else/image/upload/v1/x.png');
    expect(calls).toHaveLength(0);
  });

  it('turns a failed upload into a clear 502, without leaking Cloudinary details', async () => {
    const http = vi.fn(async () => new Response(JSON.stringify({ error: { message: 'Invalid signature' } }), { status: 401 }));
    const storage = new CloudinaryStorage(opts, http as unknown as typeof fetch, () => NOW);
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(storage.save(Buffer.from('png'), 'abc', 'png', 'image')).rejects.toMatchObject({ status: 502 });
    err.mockRestore();
  });
});

describe('storage: when Cloudinary refuses a file, the database keeps it', () => {
  const refused = async () => new Response(JSON.stringify({ error: { message: 'Invalid Signature' } }), { status: 401 });
  const cloudinary = new CloudinaryStorage({ cloudName: 'demo', apiKey: 'k', apiSecret: 'wrong', folder: 'echolink' }, refused as unknown as typeof fetch);
  const png = Buffer.concat([Buffer.from([0x89]), Buffer.from('PNG\r\n\x1a\n'), Buffer.alloc(64, 7)]);
  const webm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(64, 9)]);
  const quiet = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];

  beforeAll(() => {
    quiet.forEach((s) => s.mockImplementation(() => {}));
    setStorageForTests(new FallbackStorage(cloudinary, new DatabaseStorage()));
  });
  afterAll(() => {
    setStorageForTests(null);
    quiet.forEach((s) => s.mockRestore());
  });

  it('a new card is saved with its picture and recording, and both are served back', async () => {
    const app = createApp();
    const auth = bearer(await teacherToken());
    const folderId = (await request(app).get('/api/content/library').set(auth)).body.folders[0].id;
    const res = await request(app).post('/api/content/cards').set(auth).field('labelEn', 'Kept in database').field('folderId', folderId)
      .attach('image', png, 'p.png').attach('wordAudio', webm, 'w.webm');
    expect(res.status).toBe(201);
    const url: string = res.body.imageUrl;
    expect(url).toMatch(/^\/media\/uploads\/[0-9a-f-]{36}\.png$/);
    const pic = await request(app).get(url);
    expect(pic.status).toBe(200);
    expect(pic.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(pic.body, png)).toBe(0);

    const library = (await request(app).get('/api/content/library').set(auth)).body;
    const clip = JSON.stringify(library).match(/\/media\/uploads\/[0-9a-f-]{36}\.webm/)![0];
    const part = await request(app).get(clip).set('Range', 'bytes=0-3').buffer(true).parse((r, done) => {
      const chunks: Buffer[] = [];
      r.on('data', (c: Buffer) => chunks.push(c)).on('end', () => done(null, Buffer.concat(chunks)));
    });
    expect(part.status).toBe(206);
    expect(Buffer.compare(part.body, webm.subarray(0, 4))).toBe(0);
    expect((await request(app).delete(`/api/content/cards/${res.body.id}`).set(auth)).status).toBeLessThan(300);
  });

  it('removes its own files, and unknown names answer 404', async () => {
    const store = new DatabaseStorage();
    const url = await store.save(png, 'gone', 'png', 'image');
    await store.remove(url);
    const app = createApp();
    expect((await request(app).get(url)).status).toBe(404);
    expect((await request(app).get('/media/uploads/none.html')).status).toBe(404);
  });

  it('uses Cloudinary when Cloudinary works', async () => {
    const ok = async () => new Response(JSON.stringify({ secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/a.png' }));
    const good = new CloudinaryStorage({ cloudName: 'demo', apiKey: 'k', apiSecret: 's', folder: 'echolink' }, ok as unknown as typeof fetch);
    expect(await new FallbackStorage(good, new DatabaseStorage()).save(png, 'a', 'png', 'image')).toContain('res.cloudinary.com');
  });
});

describe('production seed passwords (SEED_TEACHER_PASSWORD / SEED_ADMIN_PASSWORD)', () => {
  it('local development and tests keep the demo passwords', () => {
    expect(seedPasswords({}, false)).toBeUndefined();
  });

  it('production uses the passwords from the environment', () => {
    expect(seedPasswords({ SEED_TEACHER_PASSWORD: 'teacher-secret-123', SEED_ADMIN_PASSWORD: 'admin-secret-4567' }, true)).toEqual({
      teacher: 'teacher-secret-123',
      admin: 'admin-secret-4567',
    });
  });

  it('production refuses to seed with missing or short passwords, naming what to set', () => {
    expect(() => seedPasswords({}, true)).toThrow(/SEED_TEACHER_PASSWORD and SEED_ADMIN_PASSWORD/);
    expect(() => seedPasswords({ SEED_TEACHER_PASSWORD: 'short', SEED_ADMIN_PASSWORD: 'admin-secret-4567' }, true)).toThrow(/SEED_TEACHER_PASSWORD \(at least 12/);
  });

  it('the seeded staff accounts get those passwords, not the demo ones', async () => {
    const bcrypt = (await import('bcryptjs')).default;
    const { PrismaClient } = await import('@prisma/client');
    const { seedDatabase } = await import('../prisma/seed');
    const { execSync } = await import('node:child_process');
    // A separate throwaway SQLite database, so the shared test data is untouched.
    const url = 'file:./test-seed-passwords.db';
    execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' });
    const db = new PrismaClient({ datasourceUrl: url });
    try {
      await seedDatabase(db, { demoMode: false, passwords: { teacher: 'teacher-secret-123', admin: 'admin-secret-4567' } });
      const teacher = await db.user.findFirstOrThrow({ where: { role: 'TEACHER' } });
      const admin = await db.user.findFirstOrThrow({ where: { role: 'ADMIN' } });
      expect(await bcrypt.compare('teacher-secret-123', teacher.passwordHash!)).toBe(true);
      expect(await bcrypt.compare('teacher123', teacher.passwordHash!)).toBe(false);
      expect(await bcrypt.compare('admin-secret-4567', admin.passwordHash!)).toBe(true);
    } finally {
      await db.$disconnect();
      const { rmSync } = await import('node:fs');
      rmSync('prisma/test-seed-passwords.db', { force: true });
      rmSync('prisma/test-seed-passwords.db-journal', { force: true });
    }
  }, 60_000);
});
