# Architecture

How EchoLink is built: the layers, the modules, the API and the mechanisms behind each quality attribute. For the
offline design in detail see [OFFLINE_AND_SYNC.md](OFFLINE_AND_SYNC.md); for adding a learning activity see
[ADDING_AN_ACTIVITY.md](ADDING_AN_ACTIVITY.md).

For UML class diagrams (domain model, backend, frontend) see [CLASS_DIAGRAM.md](CLASS_DIAGRAM.md).

## Contents

- [Physical view](#physical-view)
- [Layers (development view)](#layers-development-view)
- [Modules (logical view)](#modules-logical-view)
- [API and access control](#api-and-access-control)
- [Key mechanisms](#key-mechanisms)
- [Two design modes](#two-design-modes)
- [Screen sizes](#screen-sizes)
- [Performance measurements](#performance-measurements)

## Physical view

In production everything runs as one Render web service, so the tablet and the staff browser talk to a single HTTPS
address. The database is Neon PostgreSQL; pictures and recordings uploaded by teachers are stored in Cloudinary. How to
set it up: [DEPLOYMENT.md](DEPLOYMENT.md).

```mermaid
flowchart LR
  subgraph Tablet["Child tablet: PWA in the browser"]
    UI["Child screens<br/>Learn and Talk"] --> RW["recordWriter"]
    RW --> IDB[("IndexedDB<br/>records = sync queue,<br/>bundle per child")]
    IDB --> SM["syncManager"]
    SW["Service worker<br/>app + pictures + recordings"]
  end
  subgraph Laptop["Teacher / admin browser"]
    Portal["Dashboard, Students, Reports,<br/>Content library, Admin"]
  end
  subgraph Render["Render web service (Node.js, one HTTPS origin)"]
    APP["/ : the built PWA"]
    MW["/api: authenticate → requireRole → ownsStudent"] --> CT["controllers (zod)"] --> SV["services<br/>mastery, levels, progress, content, sync"]
    MEDIA["/media: seeded pictures and audio"]
    ST["storage interface"]
    SV --> ST
  end
  DB[("Neon PostgreSQL<br/>(Prisma)")]
  CDN[("Cloudinary<br/>uploaded pictures<br/>and recordings")]
  SV --> DB
  ST -- "signed upload / delete" --> CDN
  UI -- "GET /api/me/bundle" --> MW
  SM -- "POST /api/sync" --> MW
  Portal -- "/api/students, /mastery, /levels, /content, /admin" --> MW
  SW -. "precache" .-> APP
  SW -. "cache-first" .-> MEDIA
  SW -. "cache-first" .-> CDN
```

| Node | Production | Development (laptop) |
|---|---|---|
| Web server | Render free web service, Singapore: Express serves `/api`, `/media` and the built PWA (`SERVE_FRONTEND=true`) | Vite serves the app and proxies `/api` and `/media` to Express |
| Database | Neon PostgreSQL 17, Singapore (`backend/prisma/postgres/schema.prisma`) | SQLite file (`backend/prisma/schema.prisma`) |
| Uploaded files | Cloudinary (`STORAGE=cloudinary`), or the `UploadedFile` table when Cloudinary refuses a file | `backend/media/uploads/` (`STORAGE=local`) |
| Seeded pictures and audio | in the repository, served by Express | the same |

- **Frontend:** React 18 + Vite + Tailwind CSS, delivered as a PWA. The browser only ever talks to one origin for the
  app and the API: the Render address in production, the Vite server (which proxies) in development.
- **Backend:** Node.js + Express 5 REST API in TypeScript, bundled with esbuild for production. Prisma with SQLite in
  development and tests, PostgreSQL in production: the PostgreSQL schema is generated from the SQLite one, so the
  models can't drift apart (a test and the Render build both check it).
- **Uploads behind an interface:** `MediaStorage` (`backend/src/services/storage/`) has two implementations, local
  disk and Cloudinary, chosen by `STORAGE`. Render's disk is wiped on every deploy, so production uploads must live
  outside the server.
- **Tablet storage:** IndexedDB (Dexie.js) for records and the per-child bundle; the service worker (Workbox) for the
  app shell, pictures and recordings, including uploads served by Cloudinary.
- **Availability:** Render routes traffic to a new version only after `GET /api/health` (which also queries the
  database) answers 200. The free service sleeps when idle; the tablet keeps working offline until it wakes.

## Layers (development view)

```
backend/
  prisma/            schema.prisma + migrations/ (SQLite), postgres/ (generated PostgreSQL schema + its migrations),
                     seed.ts, seed-cli.ts, seed-data/*.json  (content is data, not code)
  scripts/           postgres-schema.ts (generate/check the PostgreSQL schema), test-postgres.mjs, asset scripts
  media/             images/, avatars/, audio/<voice pack>/, uploads/ (development only)
  src/
    routes/          URL -> middleware chain -> controller  (routes/index.ts = access-control map)
    middleware/      authenticate -> requireRole -> ownsStudent, errorHandler, upload (multer, in memory)
    controllers/     validate input (zod), call a service, send JSON
    services/        business rules: masteryRule (the pure rule), masteryService (Mastery Bridge),
                     levelRule (pure), levelService (Move up suggestions), levelRules (highest level built),
                     progressReport (pure dashboard rules), progressService, contentService, adminService,
                     studentService, bundleService, mediaStore (upload type check + saving), autoSeed,
                     storage/ (MediaStorage interface: localStorage, cloudinaryStorage, databaseStorage)
    sync/            POST /api/sync: sessions, answers and AAC sentences from the tablet
    models/          roles, request schemas (auth, student settings, content, admin)
  tests/             API and rule tests (Vitest + Supertest, own throwaway database)
frontend/src/
  app/               router (lazy staff routes), RequireRole, AuthProvider, ProfileProvider, child home
  components/        shared UI: CardTile, CalmButton, useCalmTap, HoldButton, ChildTopBar, ChildAvatar,
                     AnimalAvatar, MeadowScene, WakingUp, staffUi, StaffLayout, theme.css (both design modes)
  features/          one folder per proposal module
    auth/            picture login, staff login
    learning/        LearningEngine, activity plug-in contract + registry, activities/<plug-in>/, errorless
    aac/             CommunicationBoard, SentenceStrip, boardLayout, sentence, BoardEditor (teacher)
    mastery/         ApprovalQueue, masteryText, levelText
    rewards/         StarTotal, StarRow, AllDone, celebrate, starRules
    progress/        TeacherDashboard, StudentsPage, ReportsPage, StudentPage, ProgressReport, charts,
                     classOverview (class figures)
    profile/         SettingsForm + settingsRules, LevelSettings, UnitAssignment
    content/         ContentBuilder: CardForm, CardDetails, EditCard, UnitForm, FolderForm, CardLibrary, VoiceRecorder, PhotoPicker
    admin/           AdminHome: TeachersPanel, StudentsPanel
  services/          apiClient, audioService, recordWriter, offlineStore (Dexie), syncManager, pwa,
                     childBundle, imagePreloader, perfLog, serverReady, staffLive
docs/                architecture notes, guides, assets/ (logo, banner), screenshots/
```

Controllers never talk to the database: they validate input and call a service. Services hold the business rules,
and the rules that matter most (mastery, progress figures) are pure functions with their own tests.

## Modules (logical view)

```mermaid
flowchart LR
  L["Receptive Learning Engine"] -->|answers| P["Progress tracking"]
  P -->|finished session| M["Mastery Bridge"]
  M -->|teacher approves| A["Expressive AAC Engine"]
  A -->|sentences| P
  S["Student profile and sensory settings"] -.-> L
  S -.-> A
  C["Content management"] -.->|cards, units, recordings| L
  C -.-> A
  O["Offline storage and sync"] --- L
  O --- A
  U["Authentication and user management"] -.->|guards every screen| L
```

- **Learning → Progress → Mastery → AAC** is the closed loop of the proposal.
- Both engines read the sensory settings and the content from the child's bundle.
- Every record goes through offline storage and sync.

## API and access control

Every protected route group passes through the same chain (`backend/src/routes/index.ts`):

```
authenticate  -> who are you?             401 if not logged in, bad token or deactivated account
requireRole   -> is your role allowed?    403, e.g. a child token on /admin
ownsStudent   -> is this your student?    404 for another teacher's student (not 403: privacy)
```

| Endpoint | Roles | What |
|---|---|---|
| `GET /api/auth/avatars` | public | first name and picture of each active child (picture login) |
| `POST /api/auth/child-login` | public | log in by tapping a picture |
| `POST /api/auth/login` | public | staff email + password |
| `GET /api/auth/me` | any logged-in role | who am I |
| `POST /api/auth/password` | teacher, admin | change your own password (asks for the current one) |
| `GET /api/me/bundle` | child (own data) | everything one tablet needs: settings, units, board, voice pack, star total |
| `POST /api/sync` | child (own data) | queued sessions, answers and sentences from the tablet |
| `GET /api/students`, `GET /api/students/:id` | teacher (own), admin | student list and profile |
| `PATCH /api/students/:id/settings` | teacher (own), admin | change some sensory settings |
| `PUT /api/students/:id/levels` | teacher (own), admin | set the Learn or Numbers level directly |
| `PUT /api/students/:id/units` | teacher (own), admin | the full list of assigned units |
| `GET /api/students/:id/progress?days=` | teacher (own), admin | the progress report |
| `GET/POST /api/students/:id/board-cards`, `DELETE …/:cardId` | teacher (own), admin | the child's board |
| `GET /api/mastery/suggestions` | teacher (own), admin | the approval queue |
| `POST /api/mastery/suggestions/:id/approve` / `reject` | teacher (own), admin | Approve / Not yet |
| `GET /api/levels/suggestions` | teacher (own), admin | children ready for the next level |
| `POST /api/levels/suggestions/:id/approve` / `reject` | teacher (own), admin | Move up / Not yet |
| `GET /api/content/library` | teacher, admin | units, folders, cards with their recordings |
| `POST /api/content/units` | teacher, admin | new unit |
| `POST /api/content/cards` (multipart) | teacher, admin | new card: `image`, `wordAudio`, `promptAudio` |
| `PATCH /api/content/cards/:id` (multipart) | card's maker, admin | change names, category, unit, picture (not the core row) |
| `DELETE /api/content/cards/:id` | card's maker, admin | take it out of the library, Learn and Talk; its row stays, without folder and unit, for the reports |
| `POST /api/content/folders`, `DELETE /api/content/folders/:id` | teacher, admin | new Talk category; delete an empty one |
| `PUT /api/content/cards/:id/audio` (multipart) | card's maker, admin | record or replace a word / prompt |
| `GET/POST /api/admin/teachers`, `PATCH …/:id` | admin | teacher accounts |
| `POST /api/admin/students` (multipart), `PATCH …/:id` | admin | enrol, assign, deactivate |

A child can only ever reach their own data: there is no `:id` under `/api/me` or `/api/sync`, because the student id
comes from the verified token.

## Key mechanisms

### Mastery Bridge

- **The rule** (`backend/src/services/masteryRule.ts`, a pure function): first-try accuracy on one card across the last
  3 sessions in which it appeared must reach the child's threshold (default 80%). Answers reached after a hint count
  as not first-try correct. Fewer than 3 sessions means not enough evidence yet.
- **When it runs:** when a finished session is synced (`backend/src/sync/syncService.ts` →
  `masteryService.evaluateMastery`), so a suggestion never appears halfway through a session. Re-sent batches never
  create duplicates.
- **Approving** (`POST /api/mastery/suggestions/:id/approve`) writes the decision and the `UnlockedCard` in one
  transaction. Deciding twice gets 409. **Not yet** keeps the card off the board; it is suggested again only
  after the child practises it in a new session that still meets the rule.
- Answers at Learn level 1 don't count towards mastery: its two pictures are so different that a right answer doesn't show
  the child knows the word. Numbers are not words, so they are never mastered.

### Levels

- Learn (levels 1–2) and Numbers (levels 1–5) each have their own level on the child's profile.
- **The rule** (`backend/src/services/levelRule.ts`, a pure function): the last 3 finished sessions are all at the child's
  current level, and at least 80% of their answers were right on the first tap. A level that isn't built is never
  suggested (`MAX_LEVEL` in `levelRules.ts`).
- **When it runs:** after the Mastery Bridge, when a finished session is synced (`levelService.evaluateLevel`).
- **Only a teacher or admin changes a level.** **Move up** changes it by one. **Not yet** leaves it, and the child is
  suggested again only after 3 new sessions that meet the rule. Setting a level by hand closes a waiting suggestion.

### Communication board

- **Positions never move** (`frontend/src/features/aac/boardLayout.ts`): grid size from the profile, cards in unlock
  order, every page padded to the full grid with empty slots, folders only shown when they hold a card. A new card is
  always added after the existing ones.
- The grid is sized from the space left on screen, and pictures shrink to fit their labels (`CardTile fill`), so the
  layout never shifts. Each screen size has one fixed arrangement of strip, core row, folder tabs and grid
  (`boardArrangement.ts`, see [Screen sizes](#screen-sizes)).
- Every sentence spoken from the strip is saved as an AAC record through `recordWriter`.

### Learning engine and activity plug-ins

- `LearningEngine.tsx` runs one session of any plug-in: plan, preload every picture and sound, run, finish. It never
  imports a specific activity; it gets one from the registry by id.
- **Errorless protocol** (`errorless.ts`): first wrong tap = the card sways and the prompt repeats; second wrong tap =
  the other cards fade and the correct card glows. Every question ends in success.
- Plug-in contract: `activityTypes.ts`. See [ADDING_AN_ACTIVITY.md](ADDING_AN_ACTIVITY.md).

### Progress figures

- One pure function, `backend/src/services/progressReport.ts`, so every definition is unit-tested. Accuracy counts
  only first-try answers (the same rule as the Mastery Bridge); response time is the median, so one long pause
  doesn't distort it.
- Class figures on the dashboard (sessions this week, the accuracy trend, the activity feed) are computed in the
  browser from the per-student reports (`frontend/src/features/progress/classOverview.ts`). Limit: each report lists
  the latest 20 sessions and 50 sentences, so "this week" and the 4-week trend count at most those.

### Content as data

- Cards, units, folders, voice packs and accounts are seeded from `backend/prisma/seed-data/*.json`; no card is in
  code.
- A teacher's new card is a `Card` row plus uploaded files (`backend/media/uploads/` locally, Cloudinary in
  production), and a recording is an `AudioClip` in
  the `en-default` / `ms-default` voice pack. The tablet gets both through the normal child bundle.
- **Uploads are checked by their bytes, not their name** (`backend/src/services/mediaStore.ts`): only JPG, PNG and
  WebP pictures and WebM, Ogg, MP4/M4A, WAV and MP3 recordings, 5 MB per file. The server picks the file name (a
  UUID) and extension, so an HTML or SVG file can never be uploaded and served back as a page.

### Security

- Passwords are bcrypt-hashed; `authenticate` re-reads the account on every request, so a deactivated account is
  locked out at once even with a valid token.
- Every request body is validated with zod (`backend/src/models/*Schemas.ts`); unknown fields are refused.
- Frontend route guards (`frontend/src/app/RequireRole.tsx`) keep each role on its own screens; the backend chain is
  the real enforcement.
- Production secrets (JWT secret, database URLs, Cloudinary keys) live only in Render's environment settings. With
  `NODE_ENV=production` the server refuses to start with a missing or development JWT secret, no database URL or
  missing Cloudinary keys (`backend/src/config.ts`).
- Cloudinary uploads and deletes are signed on the server; the browser never sees the API secret, and the server
  chooses every file's name. Render serves everything over HTTPS (needed for the service worker and the microphone).

## Two design modes

The UI has two looks for two very different user groups (`frontend/src/components/theme.css`).

**Child screens: calm.** Nunito font, warm pastels, ≥ 64 px targets, no hover effects, no looping animation, no charts.

- The child's screens share one top bar: picture, name and star total (`ChildTopBar.tsx`). During a Learn or Numbers
  session it shows the session's row of stars instead (`StarRow.tsx`). The adult-only
  hold-for-home and hold-to-log-out buttons need a 0.7 s press, shown by a filling ring (`HoldButton.tsx`).
- A child without a photo gets an illustrated animal, stored with them (`User.avatarAnimal`: named in the seed data,
  the admin's choice or the least-used animal at enrolment), so it never changes, not even after a database reset (`avatarChoice.ts`,
  `backend/src/services/avatarAnimals.ts`).
  The login tiles show no stars: the screen is public, and stars are a personal reward, not a score to compare.
- Background scene (`MeadowScene.tsx`): a still meadow with sky, soft sun, three hills and a few plants, behind the picture
  login, the child's home and "All done". The **Background pictures** sensory setting turns it off on home and "All done";
  the login always shows it, because no child is chosen yet.
- Learn and Numbers: a row of five stars, a speaker button that says the question again, the cards, and a Next button once
  the child has the right answer. The question is never written, because that would show the word. Talk is reached from
  home only.
- Talk: strip chips with a remove button each (48 px, the one target under 64 px), Clear and Speak, a "Core words"
  panel, folder tabs with icons in a 16rem column beside the grid (phones: see [Screen sizes](#screen-sizes)).
- One side margin on every child screen (`child-gutter`): 1rem on a small phone up to 2rem on a tablet, more where a
  device's safe area (notch) needs it.
- All motion stops when the profile has animations off or the device asks for reduced motion.

**Teacher and admin portal: SaaS dashboard.** Geist font and a neutral palette: the same token names are redefined
inside `.staff-theme`, so staff components change look without touching child screens.

- Sidebar navigation (an icon rail on a portrait tablet, a menu button and drawer on a phone); the top bar says when
  the screen last got data ("Live · 14:32") and when the browser is offline. It never claims "all tablets synced": the server cannot see records still waiting on a tablet.
- Staff pages and the charts library load as separate chunks, so the child screens never run them. They are kept on the
  device with the rest of the version: an open older version never asks the server for a file that a deploy has removed.
- Contrast ratios of every colour are listed in the `theme.css` header; all pass WCAG AA.

## Screen sizes

Every screen works from a 320 px phone to a 4K smartboard, in portrait and landscape, and at 200% browser zoom: no
sideways scrolling, nothing cut off, no layout shift while a page loads.

**Child screens: one fixed arrangement per screen size.** `frontend/src/app/childLayout.ts` names three layouts; CSS
(the `stacked:` and `compact:` variants in `theme.css`) and JavaScript (`useChildLayout`) use the same media
queries, and a test checks they stay equal. The arrangement only changes when the device is rotated or the window is
resized, never while the child is using a screen.

| Layout | Screens | Talk board | Learn |
|---|---|---|---|
| wide | tablets, laptops, desktops, smartboards | strip with 5–6 slots, Clear and Speak beside it; core row; folder tabs in a column beside the grid (small tiles in rows when there are more than 4) | stars, speaker button, cards and Next, one under the other |
| stacked | portrait phones (and windows under 30rem) | Clear and Speak in the top bar; strip with 3–5 slots; core row 5 across, or 3 + 2 on a phone under 380 px; folder tabs as a row above the grid; page buttons beside the grid, or below it when the grid needs the width | the same order, smaller; 4 cards as 2 × 2 |
| compact | landscape phones, short windows, 200% zoom | home, picture, strip (3–6 slots), Clear and Speak in one row; core row; folder tabs in a block beside the grid | speaker button, cards and Next side by side, under the stars |

- Every touch target stays at least 64 px (the strip's remove buttons 48 px): `boardArrangement.ts` only gives the
  strip as many slots, and the core row as many columns, as fit at that size (`boardArrangement.test.ts` checks every
  size and grid). A full strip still speaks a tapped card, as before.
- Sizes are fluid in between (`clamp()`, container query units): the Learn cards and the board grid take the space
  that is left, never below 64 px.
- Large screens: above 1920 × 1080 every size (all in rem) scales up in proportion, so a 4K smartboard shows the same
  layout as a 1920 × 1080 screen instead of tiny cards; content keeps a maximum width and stays centred.
- **Fewer cards per page instead of scrolling.** Where the teacher's grid doesn't fit at 64 px a card, the board shows
  the largest smaller grid that does (`pageGrid` in `boardArrangement.ts`), with the existing paging for the rest:
  a 3 × 3 board is 2 × 3 per page at 360 × 640 and on landscape phones under 400 px tall, and 2 × 2 at 320 × 568. Cards
  keep their order, and positions are fixed on each page. The board never scrolls. The teacher's Settings tab says so
  under "Board grid size".

**Staff portal.** Full sidebar from 1024 px, an icon rail from 768 px, and below that a top bar with a menu button that
opens the links in a drawer. Tables turn into stacked cards when their box is narrower than 44rem (a container query,
so it also works beside the sidebar and at 200% zoom). Summary cards and the board editor wrap into as many columns
as fit; charts resize with their panel. Pinch-zoom is allowed on staff pages (adults may need it) and off on child
screens (a pinch would move every card); `app/viewportZoom.ts`.

**No layout shift.** The first render waits (at most 1 s) for the page's font, so text never reflows when the font
arrives; placeholders have the size of what replaces them (login tiles, the "Live" status, the page subtitle); notes
that used to sit under loading content are above it.

**Checked** with an automated audit in Chrome at 20 sizes (320 × 568 to 3840 × 2160, portrait and landscape, and
1280 × 800 at 200% zoom) and in WebKit (Safari's engine) at the phone and iPad sizes, on every screen: horizontal
overflow, content past an edge, cut-off text, targets under 64 px (child) or 24 px (staff), overlapping controls and
cumulative layout shift. See [TESTING.md](TESTING.md#checks-done-in-a-real-browser).

## Performance measurements

In development, the browser console prints a line for every card tap, e.g.
`[perf] match: correct: tap→audio 0.8 ms, tap→paint 9.8 ms`; `__echolinkTimings.summary()` prints p50/p95. On a tablet
with the production build, run `localStorage.setItem('echolink.perf', '1')` in its console first.

| Measured (Chrome, built app) | Tap → audio | Tap → screen |
|---|---|---|
| Learn: card | 0.4–9.4 ms | 8.2–14.7 ms |
| Talk: core and board cards | 1.0–2.6 ms | 9.3–14.1 ms |
| Talk: Speak (sentence) | 0.6–0.8 ms | 9.2–14.0 ms |

| Measured with the reward animation (Chrome, built app, touch) | Tap → audio | Tap → screen |
|---|---|---|
| Phone 390 × 844: Learn card / Talk cards / Speak | 0.8–2.4 / 1.3–9.9 / 0.6 ms | 14.3–16.4 / 15.0–23.6 / 14.9 ms |
| Phone, CPU slowed 4× (a mid-range phone) | 2.3–11.1 / 6.2–8.3 / 6.1 ms | 15.4–25.6 / 15.5–24.6 / 13.6 ms |
| Tablet 1024 × 768: Learn card / Talk cards / Speak | 0.7–2.4 / 1.4–1.7 / 1.2 ms | 15.0–16.2 / 14.6–17.0 / 14.2 ms |
| Tablet, CPU slowed 4× | 2.2–11.0 / 5.4–8.7 / 3.8 ms | 15.3–27.7 / 15.2–21.2 / 13.6 ms |

The reward (the star floating to its place in the row) runs after the tap's first paint, and the child never has to wait
for it: Next appears as soon as the answer is right.

Target: under 100 ms. Every picture and recording of a session or board is preloaded and decoded before the first
tap, so a tap only has to start an already-decoded sound.
