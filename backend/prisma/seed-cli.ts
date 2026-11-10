/**
 * Command line: (re)load the demo data into the database in DATABASE_URL.
 *   npm run db:seed -w backend                 (SQLite, development)
 *   npm run db:reset:prod -w backend           (PostgreSQL, runs this after the reset)
 *
 * WARNING: seeding deletes every existing row first (see seed.ts).
 * The data loading itself lives in seed.ts, so the server and the tests can
 * use it without running this file.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from './seed';

const prisma = new PrismaClient();
const demoMode = (process.env.DEMO_MODE ?? 'true') === 'true';

seedDatabase(prisma, { demoMode })
  .then((r) => {
    console.log(`Seeded ${r.cards} cards, ${r.clips} audio clips, ${r.students} students (DEMO_MODE=${demoMode}).`);
    if (r.clips === 0) console.log('No audio files found: run `npm run assets:audio -w backend` (Windows) to generate placeholders.');
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
