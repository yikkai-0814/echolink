import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Tests use their own SQLite file, rebuilt and re-seeded before every run,
    // so they never touch the development database. `npm run test:postgres`
    // sets TEST_DATABASE_URL to run the same tests on PostgreSQL instead.
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'file:./test.db',
      STORAGE: 'local',
      SERVE_FRONTEND: 'false',
      JWT_SECRET: 'test-secret',
      DEMO_MODE: 'true',
      // Content Builder uploads made by tests go here, never into media/uploads.
      UPLOADS_DIR: 'tests/.uploads',
    },
    globalSetup: ['./tests/globalSetup.ts'],
    // All test files share one database, so run them one after another.
    fileParallelism: false,
  },
});
