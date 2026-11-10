/**
 * First deploy: load the demo data when the database is still empty
 * (AUTO_SEED=true on Render, whose free plan has no shell to run a command).
 *
 * Safe to run on every start: it only seeds when there is no user at all, so
 * it never touches a database that is in use. To start over on purpose, use
 * `npm run db:reset:prod -w backend`, then restart the service: it seeds
 * itself on start (see docs/DEPLOYMENT.md).
 */
import { prisma } from '../db';
import { config } from '../config';
import { seedDatabase } from '../../prisma/seed';

export async function seedIfEmpty(): Promise<boolean> {
  if ((await prisma.user.count()) > 0) return false;
  const r = await seedDatabase(prisma, { demoMode: config.demoMode });
  console.log(`[seed] empty database: loaded the demo data (${r.cards} cards, ${r.students} students, DEMO_MODE=${config.demoMode})`);
  return true;
}
