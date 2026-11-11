/**
 * First deploy: load the demo data when the database is still empty
 * (AUTO_SEED=true on Render, whose free plan has no shell to run a command).
 *
 * Safe to run on every start: it only seeds when there is no user at all, so
 * it never touches a database that is in use. To start over on purpose, use
 * `npm run db:reset:prod -w backend`, then restart the service: it seeds
 * itself on start (see docs/DEPLOYMENT.md).
 *
 * Passwords: the live site is public, so in production the seeded teacher
 * and admin accounts get the passwords from SEED_TEACHER_PASSWORD and
 * SEED_ADMIN_PASSWORD (set in Render, never committed), not the demo
 * passwords. Without them the server refuses to seed. Local development
 * keeps the demo passwords.
 */
import { prisma } from '../db';
import { config } from '../config';
import { seedDatabase } from '../../prisma/seed';

export const MIN_SEED_PASSWORD_LENGTH = 12;

/** The passwords to seed with: production reads them from the environment (both required). */
export function seedPasswords(env: NodeJS.ProcessEnv, isProduction: boolean): { teacher: string; admin: string } | undefined {
  if (!isProduction) return undefined;
  const teacher = env.SEED_TEACHER_PASSWORD ?? '';
  const admin = env.SEED_ADMIN_PASSWORD ?? '';
  const problems = [
    teacher.length < MIN_SEED_PASSWORD_LENGTH && 'SEED_TEACHER_PASSWORD',
    admin.length < MIN_SEED_PASSWORD_LENGTH && 'SEED_ADMIN_PASSWORD',
  ].filter(Boolean);
  if (problems.length) {
    throw new Error(
      `Refusing to seed the production database with the public demo passwords: set ${problems.join(' and ')} (at least ${MIN_SEED_PASSWORD_LENGTH} characters) in the environment.`,
    );
  }
  return { teacher, admin };
}

export async function seedIfEmpty(): Promise<boolean> {
  if ((await prisma.user.count()) > 0) return false;
  const passwords = seedPasswords(process.env, config.isProduction);
  const r = await seedDatabase(prisma, { demoMode: config.demoMode, passwords });
  console.log(
    `[seed] empty database: loaded the demo data (${r.cards} cards, ${r.students} students, DEMO_MODE=${config.demoMode}${passwords ? ', staff passwords from SEED_*_PASSWORD' : ''})`,
  );
  return true;
}
