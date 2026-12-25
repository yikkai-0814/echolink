# Development notes

Practical notes for the team: content and media, Bahasa Melayu recordings, the database schema, ports, and tooling
quirks. Deploying to Render: [DEPLOYMENT.md](DEPLOYMENT.md).

## Contents

- [Commands](#commands)
- [Pictures and recordings](#pictures-and-recordings)
- [Bahasa Melayu recordings](#bahasa-melayu-recordings)
- [Symbols and licences](#symbols-and-licences)
- [Changing the database schema](#changing-the-database-schema)
- [Notes for teammates](#notes-for-teammates)

## Commands

| Command | What it does |
|---|---|
| `npm run setup` | creates `backend/.env`, builds the SQLite database, loads the seed data |
| `npm run dev` | API on :4000 and app on :5173 (no service worker) |
| `npm run preview` | builds the PWA; API on :4000 and app on :4173 (offline mode works) |
| `npm run preview:https` | the same on `https://<laptop-LAN-IP>:4443`, see [TABLET_SETUP.md](TABLET_SETUP.md) |
| `npm run db:reset` | wipes the database and re-seeds it (repeat the demo from the start) |
| `npm test`, `npm run typecheck` | all tests, TypeScript, see [TESTING.md](TESTING.md) |
| `npm run build:prod`, `npm run start:prod` | what Render runs: build everything, then migrate PostgreSQL and start (needs the production variables). Not for the laptop: it switches the Prisma client to PostgreSQL. If you ran it, stop `npm run dev` and run `npx prisma generate` in `backend/` to switch back |
| `npm run db:schema:postgres -w backend` | regenerates `prisma/postgres/schema.prisma` from `prisma/schema.prisma` |
| `npm run test:postgres -w backend` | the backend tests on PostgreSQL (`TEST_DATABASE_URL`, wiped), see [DEPLOYMENT.md](DEPLOYMENT.md#running-the-tests-on-postgresql) |
| `npm run db:reset:prod -w backend` | empties the production database, see [DEPLOYMENT.md](DEPLOYMENT.md#resetting-the-production-data) |
| `npm run assets:symbols -w backend` | re-downloads the pinned ARASAAC pictograms (PNG checks first) |
| `npm run assets:images -w backend` | placeholder pictures for cards without one |
| `npm run assets:audio -w backend` | placeholder English audio (Windows text-to-speech) |

Only one EchoLink API can use port 4000. If `npm run dev` is running, stop it before `npm run preview`; the API stops
with a clear message on a busy port. To run a second one, set `PORT` for the backend and `API_PORT` (same number) for
the frontend proxy.

## Pictures and recordings

- **Pictures / real photos:** put the file in `backend/media/images/`, set `"image": "my-photo.jpg"` on the card in
  `backend/prisma/seed-data/cards.json`, and remove its `symbol` field. Teachers can also add photos at runtime in
  the Content library.
- **English audio:** `backend/media/audio/en-default/`. The placeholders are Windows text-to-speech WAVs. Drop a real
  recording next to one with the same name and an `.mp3` extension (e.g. `word-apple.mp3`, `prompt-apple.mp3`) and it
  takes priority.
- After adding files, run `npm run db:reset` so the seed registers them.
- **Media URLs must change when the file changes.** The service worker caches `/media/` cache-first, so a file
  replaced under the same name keeps the old version on tablets that already have it. Uploads always get a new name,
  and the `.mp3` route above changes the URL too. If you must replace a file in place, rename it (as was done for the
  "More" card: `core-more-5508.png`).

## Bahasa Melayu recordings

`backend/media/audio/ms-default/` has no recordings yet, so every BM clip falls back to the Web Speech API
(`speak()` in `frontend/src/services/audioService.ts`). It asks for `ms-MY`, but most Windows/Edge/Chrome installs have
no Malay voice, so the browser reads Malay text with an English voice.

- **Preferred fix:** record real BM clips and drop them in `backend/media/audio/ms-default/` with the names in that
  folder's `README.txt`: at least the five core-row words, `word-<cardKey>` for every card on the BM demo board (Siti:
  `water`, `orange-juice`) and the two phrases. Then run `npm run db:reset`.
- **In the app (no files):** log in as the admin → *Content library* → *Card library* → **Record voice** on each core
  card (and Siti's board words) → *Bahasa Melayu* → Record → Save. These recordings live in the database and
  `backend/media/uploads/` (not in git), so `npm run db:reset` forgets them; for the final demo prefer the files.
- **Possible safety net:** if no `ms` voice exists, prefer an Indonesian (`id`) voice, which is much closer to Malay
  than English, and/or log a warning.
- **Check:** log in as Siti → Talk → *Saya mahu* + *air* → Speak. It must sound Malay.

## Symbols and licences

All 22 built-in cards are shown with EchoLink's own pictures (`backend/media/pictures/`). The database keeps the
address each card was seeded with, and `backend/src/services/builtInPictures.ts` exchanges it when a card is sent to
the app. The old address itself also returns the new picture, for an older app version saved on a tablet.

The earlier card pictures are **ARASAAC** pictograms (21 files). They are kept in `backend/arasaac/`, which the server
never hands out, so the app no longer shows them or their credit line. They are still in the repository, so the credit
stays here and in the README. If one is ever shown again, its credit must go back in the app. The pictograms are the property of the
Government of Aragón and were created by Sergio Palao for ARASAAC (https://arasaac.org), distributed under
**CC BY-NC-SA 4.0** (Attribution, NonCommercial, ShareAlike).

- **In the data:** every seeded card still stores its original source in `Card.imageCredit` (e.g. `ARASAAC #2462 (Sergio Palao, Gobierno de
  Aragón, CC BY-NC-SA 4.0)`). Pictogram ids are pinned in `cards.json` (`symbol` field);
  `backend/arasaac/LICENSE-ARASAAC.txt` holds the full notice.
- **Scope:** used unmodified, for non-commercial use: fine for this university prototype. A commercial deployment would
  need other symbols, for example Mulberry Symbols (CC BY-SA 2.0 UK) or the school's own photos.
- **Exception:** *soy milk* has no matching pictogram, so its earlier picture was an EchoLink placeholder (`soy-milk.svg`).
- **The "More" card** used ARASAAC #5508, the general "more" (a big group next to a small one), instead of the earlier
  spoon-and-bowl picture, which read as "more food".

## Changing the database schema

There are two databases: **SQLite** in development and tests, **PostgreSQL** in production. Prisma fixes the database
type per schema file, so there are two schema files and two migration folders:

| | SQLite | PostgreSQL |
|---|---|---|
| Schema | `backend/prisma/schema.prisma` (**edit this one**) | `backend/prisma/postgres/schema.prisma` (generated, don't edit) |
| Migrations | `backend/prisma/migrations/` | `backend/prisma/postgres/migrations/` |

The models are identical; only the `datasource` block differs. To change the schema (from `backend/`):

1. Edit `prisma/schema.prisma`.
2. SQLite migration: `npx prisma migrate dev --name <what-changed>` (stop `npm run dev` first on Windows).
3. Regenerate the PostgreSQL schema: `npm run db:schema:postgres`.
4. PostgreSQL migration: compare the previous PostgreSQL schema (from git) with the new one. No database needed:

   ```bash
   git show HEAD:backend/prisma/postgres/schema.prisma > old-postgres.prisma
   mkdir prisma/postgres/migrations/<yyyymmddhhmmss>_<what-changed>
   npx prisma migrate diff --from-schema-datamodel old-postgres.prisma      --to-schema-datamodel prisma/postgres/schema.prisma --script      > prisma/postgres/migrations/<yyyymmddhhmmss>_<what-changed>/migration.sql
   rm old-postgres.prisma
   ```

   Read the SQL before committing (a renamed column shows up as drop + add: edit it into a rename, or data is lost).
5. `npm test` (includes a check that the two schema files match), then commit all of it. Render applies the new
   PostgreSQL migration on the next deploy (`prisma migrate deploy`), keeping the data.

If step 3 is forgotten, the test suite and the Render build both fail with "prisma/postgres/schema.prisma is out of
date".

## Notes for teammates

- **Rollup uses its WebAssembly build** (`overrides` in the root `package.json`). On the development laptop, Windows
  Application Control blocked Rollup's native binary, which Vite and Vitest need. The WASM build works everywhere and
  is only slightly slower.
- **npm install scripts:** npm 11 only runs the install scripts listed under `allowScripts` in the root
  `package.json` (Prisma's engine download and esbuild's binary).
- **Prisma on Windows:** `prisma generate` can't replace its engine file while an API process is running (EPERM).
  Stop `npm run dev` first.
- **Known audit warnings (dev tools only):** Vitest 3 and the Prisma 6 CLI have advisories fixed only in their next
  major versions; vite-plugin-pwa's build tools add a few moderate ones (`glob`, `minimatch`). All run only on the
  laptop and never ship to the tablet.
- **Adding a learning activity:** see [ADDING_AN_ACTIVITY.md](ADDING_AN_ACTIVITY.md).
