import { createApp } from './app';
import { config, productionProblems } from './config';
import { seedIfEmpty } from './services/autoSeed';

// In production, refuse to start with unsafe or missing settings (e.g. the
// development JWT secret) rather than run quietly with them.
const problems = productionProblems();
if (problems.length) {
  console.error(`EchoLink API: cannot start in production:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

if (config.autoSeed) await seedIfEmpty();

// Express 5 passes a start-up error (e.g. the port is already taken by
// another EchoLink API) to this callback instead of throwing. Fail loudly,
// so the frontend is never silently talking to a different server/database.
createApp().listen(config.port, (err?: Error) => {
  if (err) {
    const inUse = (err as NodeJS.ErrnoException).code === 'EADDRINUSE';
    console.error(
      inUse
        ? `EchoLink API: port ${config.port} is already in use (is another \`npm run dev\` running?). Stop it or set PORT.`
        : `EchoLink API could not start: ${err.message}`,
    );
    process.exit(1);
  }
  console.log(
    `EchoLink API listening on http://localhost:${config.port} (DEMO_MODE=${config.demoMode}, storage=${config.storage}${
      config.serveFrontend ? ', serving the app' : ''
    })`,
  );
});
