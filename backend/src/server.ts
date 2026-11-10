import { createApp } from './app';
import { config } from './config';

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
  console.log(`EchoLink API listening on http://localhost:${config.port} (DEMO_MODE=${config.demoMode})`);
});
