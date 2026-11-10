/**
 * Runs once before all backend tests: build a fresh, throwaway test database
 * (prisma/test.db, used by nothing else) from the real migrations, load the
 * same seed data the demo uses, and empty the test uploads folder
 * (tests/.uploads, see vitest.config.ts).
 */
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../prisma/seed';

const backendRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

export default async function setup() {
  const url = 'file:./test.db';
  const dbFile = join(backendRoot, 'prisma', 'test.db');
  rmSync(dbFile, { force: true });
  rmSync(`${dbFile}-journal`, { force: true });
  rmSync(join(backendRoot, 'tests', '.uploads'), { recursive: true, force: true });

  execSync('npx prisma migrate deploy', {
    cwd: backendRoot,
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });

  const prisma = new PrismaClient({ datasourceUrl: url });
  await seedDatabase(prisma, { demoMode: true });
  await prisma.$disconnect();
}
