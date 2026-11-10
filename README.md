# EchoLink

A calm vocabulary learning and picture communication (AAC) prototype for children with ASD at PPDK USM.
Source of truth: `../EchoLink_Final_Proposal.md`.

> **Status:** all phases are done, plus a UI redesign in [two design modes](#two-design-modes-phase-f): (a) setup + auth + seed data, (b) learning engine + activity plug-ins,
> (c) Mastery Bridge + AAC board, (d) teacher dashboard + content builder + admin, (e) offline storage + sync queue
> + PWA + HTTPS preview. Start with the [demo walkthrough](#demo-walkthrough-proposal-section-5) and the
> [quality-attribute evidence](#quality-attributes-where-they-are-implemented).
>
> ⚠️ Before the final demo, see [Known issues / TODO](#known-issues--todo) (Bahasa Melayu pronunciation).

## Demo walkthrough (Proposal Section 5)

Use the built app for the demo: `npm run preview` (laptop, http://localhost:4173) or `npm run preview:https`
(tablet, see [Run it on a tablet](#run-it-on-a-tablet-https-preview)). `npm run dev` works for steps 1–5, but it has
no service worker, so step 6 needs the built app. Start from fresh data with `npm run db:reset`. Use two windows:
the tablet (child) and a laptop or private window (teacher).

| Step | What to do | Details |
|---|---|---|
| 1. Configuration | Teacher logs in (`teacher@echolink.test` / `teacher123`) → **Adam** → *Settings & units*. Show low volume, 3 matching choices, 2×2 board, labels on, Fruit assigned (Adam's seed values; change one to show it saves). | [Teacher tools](#try-the-teacher-dashboard-content-builder-and-admin-proposal-section-5-step-1-modules-4-5-6-8) |
| 2. Child login | On the tablet, tap **Adam**. Only Fruit is under Learn, and only his own board is under Talk. | [Learning engine](#try-the-learning-engine-proposal-section-5-steps-23) |
| 3. Practice | Learn → *"Find the banana"*: tap orange (sways, *"Let's try again"*), then banana (chime + star). Then grape, **apple**, orange, papaya, each first try. | [Learning engine](#try-the-learning-engine-proposal-section-5-steps-23) |
| 4. Mastery Bridge | *All done* (4 of 5 first try). Teacher dashboard: *"Adam has mastered 'apple' … Add 'apple' to Adam's Food & Drinks board?"* → **Approve**. | [Mastery Bridge](#try-the-mastery-bridge-and-the-communication-board-proposal-section-5-steps-45) |
| 5. Communicate | Tablet: Home → Talk. Apple is in *Food & Drinks*. Tap **I want** + **apple** and the strip → *"I want apple"*. | [Board](#try-the-mastery-bridge-and-the-communication-board-proposal-section-5-steps-45) |
| 6. Offline | Tablet into **Airplane Mode**. Tap **I want** + **water** + strip: the recording plays at once; under *Hold to log out* the home screen says *"Offline · 1 saved on this tablet"*. Wi-Fi back on → *"All saved"*, and the teacher's *Progress* tab shows the sentence within 15 s. | [Offline mode](#try-offline-mode-proposal-section-5-step-6) |

## Two design modes (phase f)

The UI has two looks for two very different user groups. Behaviour, the API and the mastery rule did not change
in this phase, with one exception: the child's bundle (`GET /api/me/bundle`) now includes `starTotal`, the child's
own star total, so it can be shown in the child top bar.

**Child screens: calm.** Nunito font, the warm calm palette, no hover effects, no looping animation, no charts.

- Every child screen has the same top bar: picture, name and star total (`components/ChildTopBar.tsx`). The
  hold-for-home and hold-to-log-out buttons keep their filling ring.
- A child without a photo gets an illustrated animal, chosen from their id so it never changes
  (`components/avatarChoice.ts`, `AnimalAvatar.tsx`). The login tiles show no stars: the screen is public, and stars
  are a personal reward, not a score to compare.
- Home: with **Background pictures** on (a sensory setting, default on), soft clouds sit in the empty middle of the
  top bar and rolling hills in a strip under the tiles. They are never behind a tile or any text, in pale tints about
  1.1:1 against the page, and static (`components/HomeBackground.tsx`). The strip under the tiles is kept when the
  setting is off, so the tiles never move.
- Learn: "Task X of 5", a prompt panel with a labelled Replay button, stars labelled "This session", bigger cards.
  The prompt is shown as text only when the child's labels are on, with the target word highlighted: the calm accent
  blue (4.7:1 on the panel), extra bold and softly underlined, so it never relies on colour alone. There is no
  shortcut to Talk during a session: the child reaches Talk from the home screen only.
- Talk: strip chips with a remove button each, Clear and Speak, a "Core words" panel, folder tabs with icons in a
  column beside a bigger grid. Empty slots keep every position fixed. The folder column (16rem) fits every seeded
  folder name on one line in both languages; a longer name wraps neatly inside its tab.
- Every child screen uses the same side margin (`child-gutter` in `theme.css`): at least 2rem, and more where a
  device's safe area needs it, because the app runs edge to edge (`viewport-fit=cover`).
- The chip's remove button is 48 px, the one target under the 64 px rule, so six chips fit in the strip.
- The unit picker's Home is now the same hold button as on the other child screens.

**Teacher and admin portal: SaaS dashboard.** Inter font and a neutral palette. The same token names are redefined
inside `.staff-theme` (`components/theme.css`), so staff components changed look without touching child screens.

- Sidebar (Dashboard, Students, Content library, Reports, Admin) with the user and Log out at the bottom; it becomes
  an icon rail below 1024 px.
- The top bar says when the screen last got data ("Live · 14:32") and when this browser is offline. It does not
  claim "all tablets synced": the server cannot see records still waiting on a tablet. Each tablet shows that itself.
- Dashboard: summary cards, first-try accuracy per day and sessions per day (Recharts, each with a table view), the
  approval queue as rich cards (Approve / Keep practising), and a recent activity feed.
- Students: a table with search and sortable columns. Reports: one row per student for a period, printable.
- The class figures are computed in the browser from the existing per-student report
  (`features/progress/classOverview.ts`): 2 requests per student, and each report lists the latest 20 sessions and
  50 sentences, so "this week" and the 4-week trend count at most those.
- Staff pages load as separate chunks (lazy routes), and the charts library is not precached, so a child's tablet
  never downloads it.

**Measured** (Chrome, built app, 1024×768, 1180×820 and 1280×800): no horizontal scrolling on any screen; layout
shift 0.000 on child screens (≤ 0.005 on a first login while the font loads) and ≤ 0.06 on staff pages while data
loads; tap→audio 0.4–2.0 ms and tap→screen 8.2–12.0 ms on Learn and Talk (target < 100 ms); 2×2 board cards 182 px
on an iPad (164 px before). Contrast ratios of the new staff colours are listed in the `theme.css` header; all pass
WCAG AA.

**"More" core card:** now ARASAAC #5508, the general "more" (a big group next to a small one). The old
spoon-and-bowl picture (#26913) read as "more food". The new file has its own name (`core-more-5508.png`): the
service worker caches pictures by URL, so a new picture under the old name would never reach tablets that already
have the old one.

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
- **Settings & units** (Module 5 and Section 5 step 1): volume and maximum volume, animations, labels, background
  pictures, language, matching choices, board grid size, mastery threshold, and which units the child practises. Adam's seed values are
  already the Section 5 ones, so for the demo change one (e.g. 2×2 → 3×3), save, and show it on the tablet. The
  tablet picks changes up when it next shows the home screen or opens the board.
- **Board** (Module 2): the cards on the child's board in board order, a **Remove** button, and **Add a card
  directly** (for example a photo of the child's own things). New cards always go at the end, so known cards never
  move. Adding a card that is waiting in the approval queue approves it at the same time.

**Content builder** (Module 6, *Content library* in the menu):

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

## Try offline mode (Proposal Section 5, step 6)

```bash
npm run preview    # builds the app, then API on :4000 + built app (with service worker) on http://localhost:4173
```

1. Open **http://localhost:4173** and tap **Adam**. The service worker installs on this first visit and downloads all
   of Adam's pictures and recordings in the background (a few seconds).
2. Go offline: Chrome DevTools → *Network* → **Offline** (or Airplane Mode on a tablet, see below).
3. Reload the page: the app still opens (from the service worker), with Adam's board and units (from IndexedDB).
4. Talk → **I want** + **water** → tap the strip. The recording plays at once. Back on the home screen, the small line
   under *Hold to log out* says *"Offline · 1 saved on this tablet, will upload later"*. Reloading or closing the
   tab loses nothing.
5. A whole Learn session also works offline. Its answers wait on the tablet like the sentence does.
6. Go back online. Within a moment the line says **"All saved"**. The teacher's *Progress* tab for Adam
   (*Communication board use*) shows the sentence within 15 s, without reloading. An offline Learn session also
   triggers the Mastery Bridge suggestion as soon as it is uploaded.

To see the queue itself: DevTools → *Application* → *IndexedDB* → `echolink` → `records` (`state`: queued / synced
/ parked). How it works, step by step: [docs/OFFLINE_AND_SYNC.md](docs/OFFLINE_AND_SYNC.md).

How it works, in short:

- `saveRecord()` (`frontend/src/services/recordWriter.ts`) writes every answer and sentence to **IndexedDB**
  (`offlineStore.ts`, Dexie.js) first. The Learning Engine and the board did not change: the phase (b) seam was made
  for this.
- The **sync manager** (`syncManager.ts`) uploads the queue in order with each child's own token, and retries with
  back-off (5 s → 60 s), at once when the browser comes back online, and when a new record is saved. A record leaves
  the queue only when the server lists it as accepted. Re-sending is safe because the server upserts by id.
- The **service worker** (Workbox via vite-plugin-pwa, `frontend/vite.config.ts`) precaches the app and serves
  `/media/` cache-first. It never caches `/api/`: per-child data (the bundle) is kept in IndexedDB instead, because
  several children may share a tablet.
- App updates are applied only on the home or login screen, never in the middle of a session (`services/pwa.ts`).

**Measured in Chrome** (scripted run against the built app, separate database): the app reloaded offline, a
sentence and a whole 5-question session were kept on the tablet, both uploaded on reconnect (records marked
synced), the dashboard showed the sentence after 15 s, and the Apple suggestion reached the approval queue 14 s after
reconnecting. No console errors; recordings played from the offline cache.

## Run it on a tablet (HTTPS preview)

A tablet reaches the laptop over Wi-Fi by its LAN address. Browsers only allow the microphone (Content Builder) and
service workers (offline mode) on **https** pages, or on `localhost`, so there is an HTTPS preview:

```bash
npm run preview:https   # builds, then API on :4000 + built app on https://<laptop-LAN-IP>:4443 (printed as "Network")
```

- **Quick check (no setup):** a self-signed certificate is generated. The tablet's browser warns once (*Advanced →
  Proceed*). After that the app and the microphone work, but **Chrome will not install the service worker** for an
  untrusted certificate, so there is no offline mode. The app logs a warning and otherwise works online.
- **Full PWA with offline mode:** use a certificate the tablet trusts, made with [mkcert](https://github.com/FiloSottile/mkcert):

  ```bash
  mkcert -install                                   # once per laptop: creates a local certificate authority
  mkdir frontend/certs
  mkcert -cert-file frontend/certs/echolink.pem -key-file frontend/certs/echolink-key.pem localhost 127.0.0.1 <laptop-LAN-IP>
  ```

  Copy `rootCA.pem` from the folder printed by `mkcert -CAROOT` to the tablet and install it as a trusted CA:
  - **Android:** Settings → Security → Encryption & credentials → Install a certificate → CA certificate.
  - **iPad:** AirDrop or email it → Settings → *Profile Downloaded* → Install → Settings → General → About →
    Certificate Trust Settings → turn it on.

  `npm run preview:https` uses `frontend/certs/` automatically when both files are there. The folder is in
  `.gitignore`, so keys are never committed. Then open the Network URL on the tablet, log in once with Wi-Fi, and
  (optionally) *Add to Home Screen* to run EchoLink full-screen as an app.
- Keep the laptop and tablet on the same Wi-Fi, and allow Node.js through the Windows firewall when asked.

## Quality attributes: where they are implemented

The evidence for each quality attribute in Proposal Section 2. Paths are relative to `echolink/`.

| Quality attribute | Mechanism | Where (code) | Evidence (tests / measurements) |
|---|---|---|---|
| **Usability & low sensory load** | Calm palette (WCAG AA contrast measured), no red, ≥ 64 px touch targets, gentle motion that switches off with the profile or OS setting | `frontend/src/components/theme.css`, `CalmButton.tsx`, `CardTile.tsx` | Contrast ratios in the `theme.css` header |
| | First tap acts at once; repeat taps within 300 ms ignored | `frontend/src/components/useCalmTap.ts` | `useCalmTap.test.ts` |
| | Card positions never move (fixed core row, fixed grid slots, new cards appended) | `frontend/src/features/aac/boardLayout.ts`, `CommunicationBoard.tsx` | `aac.test.ts` |
| | Errorless learning (sway + repeat, then fade + glow) | `frontend/src/features/learning/errorless.ts`, `useErrorlessPrompt.ts` | `errorless.test.ts` |
| | Per-child sensory profile, applied app-wide | `frontend/src/app/ProfileProvider.tsx`, `features/profile/SettingsForm.tsx`, `backend/src/models/studentSchemas.ts` | `teacherTools.test.ts`, `profile.test.ts` |
| | Adult-only actions need a 1.2 s hold, shown by a filling ring | `frontend/src/components/HoldButton.tsx`, `holdGesture.ts` | `holdGesture.test.ts` |
| **Performance (latency)** | Session/board pictures and recordings preloaded and decoded before use; recordings played with the Web Audio API, TTS only as fallback | `frontend/src/services/audioService.ts`, `imagePreloader.ts`, `features/learning/LearningEngine.tsx` | Dev timing log (`perfLog.ts`): tap→audio 0.5–3.8 ms, tap→paint 9–11 ms (target < 100 ms) |
| | Records saved without blocking the tap; media served from the device cache | `frontend/src/services/recordWriter.ts`, service worker in `frontend/vite.config.ts` | Offline run above (recordings played offline) |
| | Uploaded photos scaled to ≤ 800 px | `frontend/src/features/content/photo.ts` | `content.test.ts` (frontend) |
| **Fault tolerance & availability** | Every record saved to IndexedDB at once; sync queue with ordered, idempotent, retrying upload; nothing dropped on failure | `frontend/src/services/offlineStore.ts`, `syncManager.ts`, `recordWriter.ts` | `frontend/src/services/syncQueue.test.ts` (12 tests) |
| | App + media cached by a service worker; bundle stored per child | `frontend/vite.config.ts`, `frontend/src/services/pwa.ts`, `childBundle.ts` | Offline run above; [docs/OFFLINE_AND_SYNC.md](docs/OFFLINE_AND_SYNC.md) |
| | Server side: upsert by tablet id, out-of-order records retried, server-side scoring | `backend/src/sync/syncService.ts` | `backend/tests/sync.test.ts`, `mastery.test.ts` |
| **Security & privacy** | RBAC chain on every route: `authenticate → requireRole → ownsStudent` | `backend/src/routes/index.ts` (access-control map), `backend/src/middleware/` | `backend/tests/roleChecks.test.ts` (child token 403 on every staff endpoint, 404 for another teacher's student) |
| | Teachers only see their own students (and 404, not 403) | `backend/src/middleware/ownsStudent.ts`, `services/studentService.ts`, `services/masteryService.ts` | `roleChecks.test.ts`, `mastery.test.ts` |
| | Passwords bcrypt-hashed; deactivated accounts locked out at once; zod validation on every body | `backend/src/services/authService.ts`, `middleware/authenticate.ts`, `models/*Schemas.ts` | `admin.test.ts`, `roleChecks.test.ts` |
| | Uploads checked by their bytes, server-chosen names (no stored XSS) | `backend/src/services/mediaStore.ts`, `middleware/upload.ts` | `backend/tests/content.test.ts` |
| | Child token only grants the child's own data; frontend route guards per role | `backend/src/routes/meRoutes.ts`, `frontend/src/app/RequireRole.tsx` | `roleChecks.test.ts` |
| **Modifiability & extensibility** | Activity plug-in interface: a new activity is a new folder + one registry line | `frontend/src/features/learning/activityTypes.ts`, `activityRegistry.ts`, `activities/pictureMatching/` | [docs/ADDING_AN_ACTIVITY.md](docs/ADDING_AN_ACTIVITY.md), `pictureMatching.test.ts` |
| | Cards, units, folders, voice packs and accounts are data | `backend/prisma/seed-data/*.json`, `backend/media/audio/<pack>/`, `backend/prisma/schema.prisma` | Seed loads everything from JSON; no card in code |
| | Teachers add cards, units and recordings at runtime | `backend/src/services/contentService.ts`, `frontend/src/features/content/` | `backend/tests/content.test.ts` |
| | Seams for change: one record writer, one API client, SQLite ↔ PostgreSQL by config | `frontend/src/services/recordWriter.ts`, `apiClient.ts`, `backend/prisma/schema.prisma` | Phase (e) added offline storage without touching the Learning Engine or the board |

## Requirements

- Node.js 20 or newer (tested with Node 24) and npm 10+
- Windows only for regenerating placeholder audio (the generated files are committed)

## Setup

```bash
npm install
npm run setup          # creates backend/.env, builds the SQLite database, loads the seed data
npm run dev            # development: API on http://localhost:4000, app on http://localhost:5173 (no offline mode)
npm run preview        # demo: builds the PWA, API on :4000 + app on http://localhost:4173 (offline mode works)
npm run preview:https  # tablet: same, on https://<laptop-LAN-IP>:4443 (see "Run it on a tablet")
```

Open **http://localhost:5173** for development, or **http://localhost:4173** for the demo.

Only one EchoLink API can use port 4000. If `npm run dev` is already running, stop it before `npm run preview`.
The API now stops with a clear message instead of starting quietly on a busy port. To run a second one, set `PORT`
for the backend and `API_PORT` (same number) for the frontend proxy.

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
- `frontend/src/services/syncQueue.test.ts`: the **offline store and sync queue**, against an in-memory IndexedDB and
  a fake `/api/sync` with the real server's rules.
  - every record is saved on the tablet at once, even offline
  - uploaded in order once online, then marked synced
  - kept through a 500 error and a lost reply (stored once on the server)
  - an answer that arrives before its session is retried
  - saving a record again updates it in place
  - each child's records go up with their own token, even after logout on a shared tablet
  - a refused token (401) keeps the records until the next login
  - an invalid record (400) is parked without blocking the others
  - parked after 20 refusals, never deleted
  - one upload at a time
- `frontend/src/features/progress/classOverview.test.ts`: the dashboard figures (week starts Monday, pooled first-try
  accuracy, daily trend with gaps, sessions per day, activity feed wording) and the Students table search and sort.
- `frontend/src/components/avatar.test.ts`: photo or animal, and the same animal for the same child every time.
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
    progress/        TeacherDashboard, StudentsPage, ReportsPage, StudentPage (tabs), ProgressReport, charts
                     (Recharts), classOverview (class figures), Meter, progressFormat
    profile/         SettingsForm + settingsRules (sensory settings), UnitAssignment
    content/         ContentBuilder: CardForm, UnitForm, CardLibrary, VoiceRecorder + useVoiceRecorder
                     (MediaRecorder), PhotoPicker + photo (resize), recording (formats)
    admin/           AdminHome: TeachersPanel, StudentsPanel
  services/          apiClient, audioService, recordWriter, perfLog, childBundle, imagePreloader,
                     offlineStore (IndexedDB/Dexie), syncManager (sync queue), pwa (service worker, updates)
  public/icons/      PWA icons (generated from favicon.svg)
docs/                ADDING_AN_ACTIVITY.md, OFFLINE_AND_SYNC.md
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
  in their next major versions. vite-plugin-pwa's build tools (Workbox) add a few moderate ones (`glob`,
  `minimatch`). All of these run only on the laptop during development and builds, and never ship to the tablet.
- **Media URLs must change when the file changes.** The service worker caches `/media/` cache-first, so replacing a
  file under the same name (e.g. overwriting `word-apple.wav`) would keep the old sound on tablets that already have
  it. Uploads always get a new name, and the README's "drop in an `.mp3`" route also changes the URL. If you must
  replace a file in place, rename it.
- **Clearing a tablet:** Chrome → Settings → Site settings → the EchoLink address → *Clear data* removes the cached
  app, media and IndexedDB, **including records not yet uploaded**. Check the home screen says *"All saved"* first.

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
  - **Fix in the app (since phase d, no files or reset needed):** log in as the admin → *Content library* → *Card
    library* → **Record voice** on each core card (and Siti's board words) → *Bahasa Melayu* → Record → Save. Tablets
    use the recording the next time they load the card. Recordings made this way live in the database and
    `backend/media/uploads/` (not in git), so `npm run db:reset` forgets them (the files stay in `uploads/` but are no
    longer used). For the final demo prefer the files in `ms-default/`, which survive a reset.
  - **Possible extra safety net:** if no `ms` voice exists, prefer an Indonesian (`id`) voice, which is much
    closer to Malay than English, and/or log a warning so the problem is visible during setup.
  - **Check:** log in as Siti → Talk → tap *Saya mahu* + *air* and play the strip. It must sound Malay.
- [ ] **Picture login needs a connection.** A child who is already logged in keeps working offline (their token is
  on the tablet). Switching to another child while offline is not possible, because a new login needs the server
  once. For the offline demo, log Adam in while the Wi-Fi is on. (A possible extension: cache the avatars and allow
  an offline login for a child who still has a valid token on this tablet.)
- [ ] **Offline mode on a tablet needs a trusted certificate** (mkcert, see
  [Run it on a tablet](#run-it-on-a-tablet-https-preview)). With the self-signed certificate the app works online
  only. On the laptop itself, `npm run preview` (http://localhost) has full offline mode with no setup.
