/**
 * Runs the backend tests against PostgreSQL instead of SQLite.
 *
 *   TEST_DATABASE_URL="postgresql://..."  npm run test:postgres -w backend
 *
 * WARNING: the database at TEST_DATABASE_URL is WIPED (all tables dropped and
 * rebuilt from the PostgreSQL migrations, then seeded). Use a throwaway Neon
 * branch or a local test database, never production.
 *
 * Steps: generate the PostgreSQL Prisma client, run the tests, then ALWAYS
 * generate the SQLite client again so `npm run dev` and `npm test` keep
 * working.
 */
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const url = process.env.TEST_DATABASE_URL;
if (!url || !/^postgres(ql)?:\/\//.test(url)) {
  console.error('Set TEST_DATABASE_URL to a PostgreSQL connection string (a throwaway database: it will be wiped).');
  process.exit(1);
}
const where = (() => {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.pathname}`;
  } catch {
    return '(unparsable URL)';
  }
})();
console.log(`\nRunning the backend tests on PostgreSQL. This WIPES the database at ${where}.\n`);

const run = (cmd, env = {}) => execSync(cmd, { cwd: backendRoot, stdio: 'inherit', env: { ...process.env, ...env } });
let failed = false;
try {
  run('npx prisma generate --schema prisma/postgres/schema.prisma');
  run('npx vitest run', { DATABASE_URL: url, DIRECT_URL: url, TEST_DATABASE_URL: url });
} catch {
  failed = true;
} finally {
  console.log('\nRestoring the SQLite Prisma client for local development ...');
  run('npx prisma generate');
}
process.exit(failed ? 1 : 0);
