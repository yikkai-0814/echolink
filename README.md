# EchoLink

A calm vocabulary learning and picture communication (AAC) prototype for children with ASD at PPDK USM.
Source of truth: `../EchoLink_Final_Proposal.md`.

> **Status:** phases (a) setup + auth + seed data, (b) learning engine + activity plug-ins and (c) Mastery Bridge +
> AAC board are done. Phases (d) dashboard + content builder + admin and (e) offline + sync + PWA follow.
> The full demo walkthrough and the quality-attribute evidence table are added in phase (e).
>
> ⚠️ Before the final demo, see [Known issues / TODO](#known-issues--todo) (Bahasa Melayu pronunciation).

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

To leave a lesson or the Talk board early, **press and hold** the Home button (top left) until the ring around it
fills (1.2 s). A tap does nothing on purpose, so a child cannot leave by accident; it only shows a "Hold to go home"
hint. *Hold to log out* on the child home screen works the same way.

The scripted plan is used once. To repeat the demo from the start, run `npm run db:seed -w backend` (it rebuilds the
seed data, which also takes Apple off Adam's board again) or `npm run db:reset`.

## Try the Mastery Bridge and the communication board (Proposal Section 5, steps 4–5)

Continue straight after the learning session above (best with the teacher in a second browser window, or a
private window, so both stay logged in).

1. **Mastery Bridge.** Log in as `teacher@echolink.test` / `teacher123`. The dashboard's **Mastery approval queue**
   shows: *Adam has mastered "apple": correct on the first try in 3 of the last 3 sessions (100%, threshold 80%).
   Add "apple" to Adam's Food & Drinks board?* Banana is not suggested (it needed a hint), and neither is grape,
   which has only 2 sessions so far. Click **Approve**.
   - The queue refreshes every 15 seconds and when the window gets focus, so a new suggestion can take a moment.
   - **Not yet** keeps the card off the board. It is suggested again only after the child practises it in a new
     session that still meets the rule.
2. **Communication board.** On Adam's tablet: **Home**, then **Talk**. The board shows:
   - the sentence strip at the top, with buttons to say the sentence, remove the last card, and clear it
   - the fixed core row: *I want, Help, Toilet, More, Stop*
   - the *Food & Drinks* folder on a 2×2 grid: water and milk (already on Adam's board), and now **apple**, added
     after them so that no card moves
3. Tap **I want**, then **apple**. Each card speaks its word and joins the strip. Tap the strip (or the speaker
   button) and the tablet says *"I want apple"*. The sentence is saved as an AAC record (phase (d) shows it on
   the dashboard).
4. Siti (Bahasa Melayu, 2×3 board, animations off) shows the same board with *Saya mahu, Tolong, …* and
   *Makanan & Minuman*. Its audio is the Web Speech fallback: see [Known issues](#known-issues--todo).

How it works:

- The mastery rule (`backend/src/services/masteryRule.ts`, a pure function): first-try accuracy on one card across
  the last 3 sessions in which it appeared must reach the child's threshold. Answers reached after a hint count
  as not first-try correct. Fewer than 3 sessions means not enough evidence yet.
- The rule runs when a finished session is synced (`backend/src/sync/syncService.ts` →
  `masteryService.evaluateMastery`), so a suggestion never appears halfway through a session. Re-sent batches
  never create duplicates.
- Approving (`POST /api/mastery/suggestions/:id/approve`) writes the decision and the `UnlockedCard` in one
  transaction. A second click gets 409. A teacher can only see and decide on their own students' suggestions
  (404 otherwise).
- The board reloads the child's bundle every time it opens, so an approved card shows up straight away. If the
  board is already open, go Home and tap Talk again.
- Board layout (`frontend/src/features/aac/boardLayout.ts`): grid size from the profile, cards in unlock order,
  every page padded to the full grid with empty slots, folders only shown when they hold a card. The grid is sized
  from the space left on screen, and pictures shrink to fit their labels (`CardTile fill`), so the layout never
  scrolls or shifts. Checked at 1280×800 and 1024×768 with 2×2, 2×3 and 3×3 boards.

**Tap-to-feedback timing:** in `npm run dev` the browser console prints a line for every card tap, e.g.
`[perf] match: correct: tap→audio 0.8 ms, tap→paint 9.8 ms`. `__echolinkTimings.summary()` prints p50/p95. To measure
on a tablet with the production build, run `localStorage.setItem('echolink.perf', '1')` in its console first.
Measured in headless Edge on the development laptop: tap→audio 0.5–3.6 ms, tap→paint 9–11 ms (target < 100 ms).
The board logs `board: card`, `board: core card` and `board: sentence` the same way (measured 1.5–3.8 ms tap→audio,
9–11 ms tap→paint), because every board picture and recording is preloaded when the board opens.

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
- `backend/tests/masteryRule.test.ts`: the mastery rule on its own. 3 of 3 passes; 2 of 2 is not enough
  evidence; 2 of 3 fails at 80% but passes at a 60% threshold; only the last 3 sessions count; answers after a
  hint are not first-try correct; a card asked twice in one session counts twice.
- `backend/tests/mastery.test.ts`: the Mastery Bridge through the API, replaying Section 5 steps 3–5.
  - no suggestion while the session is running; exactly one (Apple) when it ends; none twice on re-sync
  - it shows in Adam's teacher's queue, but another teacher can't see or approve it (404)
  - approving puts Apple on Adam's board after the existing cards; deciding twice gets 409
  - "Not yet" keeps the card off and re-suggests it only after new practice
  - AAC sentences sync idempotently, unknown cards are rejected, and one child can't overwrite another's
- `frontend/src/features/aac/aac.test.ts`: board grid sizes, fixed card positions (a new card never moves the
  others), paging, folders, and the sentence strip.
- `frontend/src/features/mastery/masteryText.test.ts`: the wording of the teacher's approval suggestion.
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
    services/        business rules (masteryRule = the pure rule, masteryService = Mastery Bridge)
    sync/            POST /api/sync: sessions, answers and AAC sentences from the tablet
    models/          roles, request schemas
frontend/src/
  app/               router, route guard (RequireRole), AuthProvider, ProfileProvider (sensory settings), child home
  features/          one folder per proposal module (auth, learning, aac, mastery, rewards, ...)
    learning/        LearningEngine + activity plug-in contract + registry + activities/<plug-in>/
    aac/             CommunicationBoard, SentenceStrip, boardLayout (positions), sentence (strip logic)
    mastery/         ApprovalQueue (Teacher Dashboard), masteryText (suggestion wording)
  services/          apiClient, audioService, recordWriter, perfLog, childBundle, imagePreloader
                     (later: offline store, sync manager)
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
  The folder's `README.txt` lists the exact file names. This is currently audible as wrong pronunciation: see
  [Known issues / TODO](#known-issues--todo).

After adding files, run `npm run db:reset` so the seed registers them.

## Notes for teammates

- **Rollup uses its WebAssembly build** (`overrides` in the root `package.json`). On the development laptop,
  Windows Application Control blocked Rollup's native `.node` binary, which Vite and Vitest need. The WASM
  build works on every OS and only makes builds slightly slower.
- **npm install scripts:** npm 11 only runs the install scripts listed under `allowScripts` in the root
  `package.json` (Prisma's engine download and esbuild's binary).
- **Known audit warnings (dev tools only):** Vitest 3 and the Prisma 6 CLI have advisories that are fixed only
  in their next major versions. They are used only for development and testing and never ship to the tablet.

## Known issues / TODO

Fix these before the final demo.

- [ ] **Bahasa Melayu pronunciation is wrong (English voice fallback).** For a child whose language is Bahasa
  Melayu (Siti in the seed data), the core row (*Saya mahu, Tolong, Tandas, Lagi, Berhenti*), board words, sentence
  strip and learning prompts are read with English pronunciation.
  - **Why:** `backend/media/audio/ms-default/` has no recordings yet, so every BM clip falls back to the Web Speech
    API (`speak()` in `frontend/src/services/audioService.ts`). It asks for `ms-MY` and uses a voice whose language
    starts with `ms`. Most Windows/Edge/Chrome installs have no Malay voice, so the browser uses its default English
    voice and reads Malay text as if it were English.
  - **Fix (preferred, as the proposal intends):** record real BM clips and drop them in
    `backend/media/audio/ms-default/` with the names in that folder's `README.txt`. At minimum the five core-row
    words, plus `word-<cardKey>` for every card on the BM demo board (Siti: `water`, `orange-juice`) and the two
    phrases. Then run `npm run db:reset`.
  - **Possible extra safety net:** if no `ms` voice exists, prefer an Indonesian (`id`) voice, which is much
    closer to Malay than English, and/or log a warning so the problem is visible during setup.
  - **Check:** log in as Siti → Talk → tap *Saya mahu* + *air* and play the strip. It must sound Malay.
