// Creates backend/.env from .env.example the first time `npm run setup` runs.
// An existing .env is never overwritten.
import { copyFileSync, existsSync } from 'node:fs';

if (!existsSync('.env')) {
  copyFileSync('.env.example', '.env');
  console.log('Created backend/.env from .env.example');
}
