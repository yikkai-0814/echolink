/**
 * Generates prisma/postgres/schema.prisma (production: PostgreSQL on Neon)
 * from prisma/schema.prisma (development and tests: SQLite).
 *
 * Prisma fixes the database type inside the schema file, so there are two
 * files; this script keeps them identical apart from the datasource block.
 * Edit ONLY prisma/schema.prisma, then run:
 *   npm run db:schema:postgres -w backend        (write)
 *   npm run db:schema:postgres -w backend -- --check   (fail if out of date; also a test)
 *
 * After a schema change you also need a PostgreSQL migration: see
 * docs/DEVELOPMENT.md, "Changing the database schema".
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const backendRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SQLITE_SCHEMA = join(backendRoot, 'prisma', 'schema.prisma');
export const POSTGRES_SCHEMA = join(backendRoot, 'prisma', 'postgres', 'schema.prisma');

const HEADER = `// GENERATED from ../schema.prisma by scripts/postgres-schema.ts. Do not edit:
// change ../schema.prisma and run \`npm run db:schema:postgres -w backend\`.
//
// Production database: PostgreSQL (Neon). DATABASE_URL is Neon's pooled
// connection string (used by the app); DIRECT_URL is the direct one (used by
// migrations, which can't run through the pooler).

`;

/** Pure: the PostgreSQL version of the SQLite schema text. */
export function toPostgresSchema(sqlite: string): string {
  const datasource = /datasource db \{[^}]*\}/;
  if (!datasource.test(sqlite) || !sqlite.includes('provider = "sqlite"')) {
    throw new Error('prisma/schema.prisma: expected a datasource block with provider = "sqlite"');
  }
  const pg = sqlite.replace(
    datasource,
    `datasource db {\n  provider  = "postgresql"\n  url       = env("DATABASE_URL")\n  directUrl = env("DIRECT_URL")\n}`,
  );
  return HEADER + pg;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const expected = toPostgresSchema(readFileSync(SQLITE_SCHEMA, 'utf8'));
  if (process.argv.includes('--check')) {
    const current = (() => {
      try {
        return readFileSync(POSTGRES_SCHEMA, 'utf8');
      } catch {
        return '';
      }
    })();
    if (current.replace(/\r\n/g, '\n') !== expected.replace(/\r\n/g, '\n')) {
      console.error('prisma/postgres/schema.prisma is out of date: run `npm run db:schema:postgres -w backend`.');
      process.exit(1);
    }
    console.log('prisma/postgres/schema.prisma is up to date.');
  } else {
    mkdirSync(dirname(POSTGRES_SCHEMA), { recursive: true });
    writeFileSync(POSTGRES_SCHEMA, expected);
    console.log('Wrote prisma/postgres/schema.prisma');
  }
}
