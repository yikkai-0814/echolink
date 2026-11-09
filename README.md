# EchoLink

A calm vocabulary learning and picture communication (AAC) prototype for children with ASD at PPDK USM.
Source of truth: `../EchoLink_Final_Proposal.md`.

> **Status:** phases (a) setup + auth + seed data and (b) learning engine + activity plug-ins are done.
> Phases (c) mastery + AAC board, (d) dashboard + content builder + admin and (e) offline + sync + PWA follow.
> The full demo walkthrough and the quality-attribute evidence table are added in phase (e).

## Try the learning engine (Proposal Section 5, steps 2–3)

1. `npm run dev`, open http://localhost:5173 and tap **Adam**, then **Learn**.
2. Adam's next Fruit session is scripted (`DEMO_MODE=true`):
   - Q1: *"Find the banana"* with orange, banana, grape. Tap **orange** first: it sways gently, "Let's try again"
     plays, then the prompt repeats. Tap **banana**: soft chime, and a star joins the tray.
   - Q2 grape, Q3 **apple**, Q4 orange, Q5 papaya: tap the right card each time.
   - "All done!" with Echo and 6 stars (5 answers + 1 for finishing).
3. A second wrong tap on the same question fades the other cards and makes the correct one glow (try it in a
   later, random session, or with Siti).
4. Log in as the teacher afterwards: Adam's star total went from 12 to 18.

The scripted plan is used once. To repeat the demo from the start, run `npm run db:seed -w backend` (it rebuilds the
seed data) or `npm run db:reset`.

**Tap-to-feedback timing:** in `npm run dev` the browser console prints a line for every card tap, e.g.
`[perf] match: correct: tap→audio 0.8 ms, tap→paint 9.8 ms`. `__echolinkTimings.summary()` prints p50/p95. To measure
on a tablet with the production build, run `localStorage.setItem('echolink.perf', '1')` in its console first.
Measured in headless Edge on the development laptop: tap→audio 0.5–3.6 ms, tap→paint 9–11 ms (target < 100 ms).

## Requirements

- Node.js 20 or newer (tested with Node 24) and npm 10+
- Windows only for regenerating placeholder audio (the generated files are committed)

## Setup

```bash
npm install
npm run setup      # creates backend/.env, builds the SQLite database, loads the seed data
npm run dev        # API on http://localhost:4000, app on http://localhost:5173
```

Open **http://localhost:5173**.

`npm run db:reset` wipes the database and re-seeds it, for example to repeat the demo from the start.

## Accounts (seed data)

| Role | Login |
|---|---|
| Child | tap **Adam** or **Siti** on the picture login screen |
| Teacher | `teacher@echolink.test` / `teacher123` (Cikgu Aina, teaches Adam and Siti) |
| Admin | `admin@echolink.test` / `admin123` |

Adam's seeded profile is the one in Proposal Section 5: low volume, 3 matching choices, 2×2 board, labels on,
Fruit unit assigned, and two earlier 5-question Fruit sessions in which he got "Apple" right on the first try.

## Tests

```bash
npm test
```

- `backend/tests/roleChecks.test.ts`: RBAC. A child token gets 403 on teacher/admin endpoints, staff tokens get
  403 on child endpoints, a missing or bad token gets 401, a teacher gets 404 for another teacher's student, and a
  deactivated account is locked out at once.
- `backend/tests/sync.test.ts`: the sync endpoint.
  - re-sending a batch stores it once (idempotent)
  - an answer that arrives before its session is retried later
  - "first-try correct" and stars are decided by the server
  - a child can't write into another child's session
  - a scripted demo plan is used once
- `frontend/src/features/learning/errorless.test.ts`: the errorless protocol (sway, then fade + glow, always ends in
  success).
- `frontend/src/features/learning/activities/pictureMatching/pictureMatching.test.ts`: question planning
  (2/3/4 choices, no repeats in a row, scripted plan) and first-try scoring.
- `frontend/src/components/useCalmTap.test.ts`: the 300 ms repeat-tap guard.

To add a new learning activity, see [docs/ADDING_AN_ACTIVITY.md](docs/ADDING_AN_ACTIVITY.md).

The backend tests use their own throwaway database (`backend/prisma/test.db`), which is rebuilt from the migrations
on every run. They never touch the development data.

## Project layout (Development View)

```
backend/
  prisma/            schema.prisma, migrations, seed.ts, seed-data/*.json  (content is data, not code)
  media/             images/, avatars/, audio/<voice pack>/, uploads/
  src/
    routes/          URL -> middleware chain -> controller  (routes/index.ts = access-control map)
    middleware/      authenticate -> requireRole -> ownsStudent, errorHandler
    controllers/     validate input (zod), call a service, send JSON
    services/        business rules
    models/          roles, request schemas
frontend/src/
  app/               router, route guard (RequireRole), AuthProvider, ProfileProvider (sensory settings), child home
  features/          one folder per proposal module (auth, learning, aac, mastery, rewards, ...)
    learning/        LearningEngine + activity plug-in contract + registry + activities/<plug-in>/
  services/          apiClient, audioService, recordWriter, perfLog, childBundle (later: offline store, sync manager)
  components/        calm shared UI: CardTile, CalmButton, useCalmTap, HoldButton, Mascot, theme.css
```

## Symbols, licence and attribution

Card pictures are **ARASAAC** pictograms (21 of the 22 seeded cards). They are open-licensed AAC symbols widely
used in special education.

> The pictographic symbols used are the property of the Government of Aragón and have been created by
> Sergio Palao for ARASAAC (https://arasaac.org), which distributes them under a Creative Commons licence
> **BY-NC-SA 4.0** (Attribution, NonCommercial, ShareAlike).

- **Attribution in the app:** a credit line on the picture-login screen and in the staff portal footer
  (`frontend/src/components/SymbolCredit.tsx`). It's kept off the child's learning and board screens to keep
  them uncluttered.
- **Attribution in the data:** every card stores its source in `Card.imageCredit` (e.g.
  `ARASAAC #2462 (Sergio Palao, Gobierno de Aragón, CC BY-NC-SA 4.0)`). The pictogram ids are pinned in
  `backend/prisma/seed-data/cards.json` (`symbol` field). `backend/media/images/LICENSE-ARASAAC.txt` holds the
  full notice.
- **Licence scope:** the pictograms are used unmodified. **NonCommercial** use only: fine for this university
  prototype. A commercial deployment would need other symbols, for example **Mulberry Symbols**
  (CC BY-SA 2.0 UK, https://mulberrysymbols.org), or the school's own photos.
- **Re-downloading:** `npm run assets:symbols -w backend` downloads the pinned pictograms into a temporary folder,
  checks each file is a real PNG, and only then copies it into `backend/media/images/`.
- **Exception:** *soy milk* has no matching pictogram, so it keeps an EchoLink placeholder (`soy-milk.svg`).

The mascot ("Echo"), the Learn/Talk illustrations and all other UI artwork are original SVGs drawn for EchoLink.

## Placeholder content: where to put real pictures and recordings

- **Pictures / real photos:** put the file in `backend/media/images/`, set `"image": "my-photo.jpg"` on the card
  in `backend/prisma/seed-data/cards.json`, and remove its `symbol` field. Placeholders for cards without a picture
  come from `npm run assets:images -w backend`.
- **English audio:** `backend/media/audio/en-default/`. The placeholders are Windows text-to-speech WAVs
  (`npm run assets:audio -w backend`). Drop a real recording next to one with the same name and an `.mp3`
  extension (e.g. `word-apple.mp3`, `prompt-apple.mp3`) and it takes priority.
- **Bahasa Melayu audio:** `backend/media/audio/ms-default/`. **This is a group to-do:** no Malay TTS voice was
  available, so the BM core row uses the browser's Web Speech fallback until someone records the five clips.
  The folder's `README.txt` lists the exact file names.

After adding files, run `npm run db:reset` so the seed registers them.

## Notes for teammates

- **Rollup uses its WebAssembly build** (`overrides` in the root `package.json`). On the development laptop,
  Windows Application Control blocked Rollup's native `.node` binary, which Vite and Vitest need. The WASM
  build works on every OS and only makes builds slightly slower.
- **npm install scripts:** npm 11 only runs the install scripts listed under `allowScripts` in the root
  `package.json` (Prisma's engine download and esbuild's binary).
- **Known audit warnings (dev tools only):** Vitest 3 and the Prisma 6 CLI have advisories that are fixed only
  in their next major versions. They are used only for development and testing and never ship to the tablet.
