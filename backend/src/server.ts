import { createApp } from './app';
import { config } from './config';

createApp().listen(config.port, () => {
  console.log(`EchoLink API listening on http://localhost:${config.port} (DEMO_MODE=${config.demoMode})`);
});
