# EchoLink

A calm vocabulary learning and picture communication (AAC) prototype for children with ASD at PPDK USM.
Source of truth: `../EchoLink_Final_Proposal.md`.

> **Status:** phases (a) setup + auth + seed data, (b) learning engine + activity plug-ins, (c) Mastery Bridge +
> AAC board and (d) teacher dashboard + content builder + admin are done. Phase (e) offline + sync + PWA follows.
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

## Try the teacher dashboard, content builder and admin (Proposal Section 5 step 1, Modules 4, 5, 6, 8)

**Step 1, configuration (teacher).** Log in as `teacher@echolink.test` / `teacher123` and click **Adam**. His page has
three tabs:

- **Progress** (Module 8): headline numbers (first-try accuracy, sessions, answers that needed a hint, median
  response time, sentences spoken), then accuracy per word with the hints and response time, accuracy per unit,
  recent sessions, and the board usage (most-used cards and the sentence log). Choose the last 7 days, the last 30
  days or all time. The dark tick on each bar is the child's mastery threshold. "–" means no data yet, not 0%.
- **Settings & units** (Module 5 and Section 5 step 1): volume and maximum volume, animations, labels, language,
  matching choices, board grid size, mastery threshold, and which units the child practises. Adam's seed values are
  already the Section 5 ones, so for the demo change one (e.g. 2×2 → 3×3), save, and show it on the tablet. The
  tablet picks changes up when it next shows the home screen or opens the board.
- **Board** (Module 2): the cards on the child's board in board order, a **Remove** button, and **Add a card
  directly** (for example a photo of the child's own things). New cards always go at the end, so known cards never
  move. Adding a card that is waiting in the approval queue approves it at the same time.

**Content builder** (Module 6, *Content builder* in the menu):

1. **New card:** choose or take a photo (big camera photos are scaled to 800 px), type the name (English, and
   Bahasa Melayu if you have it), pick the board folder and, optionally, a unit. Then **Record** the word and the
   prompt (*"Find the water bottle"*) with the microphone (MediaRecorder, 8 s maximum), listen back, and **Save
   card**. A card with a unit is practised by every child who has that unit; a "board only" card is added to boards
   from the student's Board tab.
2. **New unit:** e.g. *Classroom / Bilik darjah*, then assign it on a student's Settings & units tab.
3. **Card library:** every card with its recordings (▶ to listen). A card without a recording is read by the
   tablet's text-to-speech voice. The teacher who made a card, or an admin, can record or replace its voice here.
   **An admin can record the Bahasa Melayu core row here** (Record voice → Bahasa Melayu): this is the in-app way to
   fix the [known BM pronunciation issue](#known-issues--todo).

Recording needs the microphone on a secure page: `http://localhost` works, but a tablet opening the laptop's LAN
address over plain `http://` can't record. There the recorder offers **choose a file** instead. Serving the app over
HTTPS fixes this. The PWA in phase (e) needs HTTPS on a tablet anyway, so plan it then.

**User management** (Module 4): log in as `admin@echolink.test` / `admin123`.

- **Teachers:** add a teacher (name, email, first password of at least 8 characters), reset a password,
  deactivate or reactivate. A deactivated teacher is logged out at once.
- **Students:** enrol a student with a photo for picture login. Without a photo they get a pastel circle with their
  initial. Assign or move a student to a teacher with the drop-down, and deactivate or reactivate them. A
  deactivated student disappears from the picture login screen, and their tablet is logged out. Their records are
  kept.
- A new teacher sees only the students assigned to them; opening another teacher's student shows "not found".

How it works:

- **API** (all behind `authenticate → requireRole`, and `ownsStudent` on every `/students/:id` route):

  | Endpoint | Roles | What |
  |---|---|---|
  | `PATCH /api/students/:id/settings` | teacher (own), admin | change some sensory settings |
  | `PUT /api/students/:id/units` | teacher (own), admin | the full list of assigned units |
  | `GET /api/students/:id/progress?days=` | teacher (own), admin | the dashboard report |
  | `GET/POST /api/students/:id/board-cards`, `DELETE …/:cardId` | teacher (own), admin | the child's board |
  | `GET /api/content/library` | teacher, admin | units, folders, cards with their recordings |
  | `POST /api/content/units` | teacher, admin | new unit |
  | `POST /api/content/cards` (multipart) | teacher, admin | new card: `image`, `wordAudio`, `promptAudio` |
  | `PUT /api/content/cards/:id/audio` (multipart) | card's maker, admin | record or replace a word / prompt |
  | `GET/POST /api/admin/teachers`, `PATCH …/:id` | admin | teacher accounts |
  | `POST /api/admin/students` (multipart), `PATCH …/:id` | admin | enrol, assign, deactivate |

- **Progress numbers** come from one pure function, `backend/src/services/progressReport.ts`, so every definition
  is unit-tested. Accuracy counts only first-try answers (the same rule as the Mastery Bridge), and response time is
  the median, so one long pause doesn't distort it.
- **Uploads are checked by their bytes, not their name** (`backend/src/services/mediaStore.ts`). Only JPG, PNG and
  WebP pictures and WebM, Ogg, MP4/M4A, WAV and MP3 recordings are accepted, with a 5 MB limit per file. The server
  picks the file name (a UUID) and extension, so an HTML or SVG file can never be uploaded and served back as a
  page. A rejected upload leaves no file behind.
- **New content is data:** a card is a `Card` row plus files in `backend/media/uploads/`, and a recording is an
  `AudioClip` in the `en-default` / `ms-default` voice pack. The tablet gets both through the normal child bundle,
  with no code changes (Modifiability).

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
  deactivated account is locked out at once. Every phase (d) endpoint is in these lists, and another teacher gets
  404 on every `/students/:id/...` route for Adam (they can't read or change him).
- `backend/tests/teacherTools.test.ts`: settings reach the child's bundle; a partial change keeps the rest; volume can
  never go above the maximum; invalid values and unknown fields get 400; unit assignment; adding cards to the board
  (at the end, never moved, core cards refused, pending suggestion approved), removing them; the progress report
  through the API, including the `?days=` filter.
- `backend/tests/progressReport.test.ts`: the report rules on their own. Accuracy is first-try only, hints are
  counted with the strong ones separately, response time is the median, there is accuracy per unit, sessions are
  newest first, finished sessions only count as completed, AAC most-used cards and multi-word sentences, and "no
  data" is null, not 0%.
- `backend/tests/content.test.ts`: the upload type check (HTML/SVG disguised as a picture refused, no file saved;
  oversized files get 413); a new card with a photo and recordings reaches the child's bundle with the recordings
  instead of TTS; duplicate names get 409; only the card's maker or an admin can re-record it; a replaced recording's
  old file is deleted; an admin can add a BM recording to a seeded core card.
- `backend/tests/admin.test.ts`: create a teacher who can log in; duplicate email 409, short password 400;
  deactivate/reactivate takes effect at once; password reset; enrolling a student (with or without a photo, default
  settings) puts them on picture login and in the right teacher's list; moving a student between teachers; a
  deactivated or non-teacher account can't be assigned; a deactivated student is blocked; placeholder avatars contain
  no markup from the name.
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
- `frontend/src/components/holdGesture.test.ts`: the press-and-hold adult buttons (Home, Log out): a tap does
  nothing, a 1.2 s hold fires once, sliding off cancels.
- `frontend/src/features/profile/profile.test.ts`: the settings form (volume ≤ maximum while sliding, only changed
  fields are sent).
- `frontend/src/features/content/content.test.ts`: recording format per browser (WebM, or MP4 on iPad), file
  extensions, photo scaling to 800 px.
- `frontend/src/features/progress/progress.test.ts`: "no data" shows as "–", rounding, and "needs practice first"
  ordering.

To add a new learning activity, see [docs/ADDING_AN_ACTIVITY.md](docs/ADDING_AN_ACTIVITY.md).

The backend tests use their own throwaway database (`backend/prisma/test.db`), which is rebuilt from the migrations
on every run, and their own uploads folder (`backend/tests/.uploads/`). They never touch the development data.

## Project layout (Development View)

```
backend/
  prisma/            schema.prisma, migrations, seed.ts, seed-data/*.json  (content is data, not code)
  media/             images/, avatars/, audio/<voice pack>/, uploads/
  src/
    routes/          URL -> middleware chain -> controller  (routes/index.ts = access-control map)
    middleware/      authenticate -> requireRole -> ownsStudent, errorHandler, upload (multer, in memory)
    controllers/     validate input (zod), call a service, send JSON
    services/        business rules (masteryRule = the pure rule, masteryService = Mastery Bridge,
                     progressReport = the pure dashboard rules, progressService, contentService, adminService,
                     studentService, mediaStore = upload type check + saving)
    sync/            POST /api/sync: sessions, answers and AAC sentences from the tablet
    models/          roles, request schemas (auth, student settings, content, admin)
frontend/src/
  app/               router, route guard (RequireRole), AuthProvider, ProfileProvider (sensory settings), child home
  features/          one folder per proposal module (auth, learning, aac, mastery, rewards, ...)
    learning/        LearningEngine + activity plug-in contract + registry + activities/<plug-in>/
    aac/             CommunicationBoard, SentenceStrip, boardLayout (positions), sentence (strip logic),
                     BoardEditor (teacher adds / removes board cards)
    mastery/         ApprovalQueue (Teacher Dashboard), masteryText (suggestion wording)
    progress/        TeacherDashboard, StudentPage (tabs), ProgressReport, Meter, progressFormat
    profile/         SettingsForm + settingsRules (sensory settings), UnitAssignment
    content/         ContentBuilder: CardForm, UnitForm, CardLibrary, VoiceRecorder + useVoiceRecorder
                     (MediaRecorder), PhotoPicker + photo (resize), recording (formats)
    admin/           AdminHome: TeachersPanel, StudentsPanel
  services/          apiClient, audioService, recordWriter, perfLog, childBundle, imagePreloader
                     (later: offline store, sync manager)
  components/        calm shared UI: CardTile, CalmButton, useCalmTap, HoldButton, Mascot, theme.css;
                     staffUi (panels, fields, buttons for the teacher/admin portal)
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
  - **Fix in the app (since phase d, no files or reset needed):** log in as the admin → *Content builder* → *Card
    library* → **Record voice** on each core card (and Siti's board words) → *Bahasa Melayu* → Record → Save. Tablets
    use the recording the next time they load the card. Recordings made this way live in the database and
    `backend/media/uploads/` (not in git), so `npm run db:reset` forgets them (the files stay in `uploads/` but are no
    longer used). For the final demo prefer the files in `ms-default/`, which survive a reset.
  - **Possible extra safety net:** if no `ms` voice exists, prefer an Indonesian (`id`) voice, which is much
    closer to Malay than English, and/or log a warning so the problem is visible during setup.
  - **Check:** log in as Siti → Talk → tap *Saya mahu* + *air* and play the strip. It must sound Malay.
