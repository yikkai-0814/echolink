# Architecture

How EchoLink is built: the layers, the modules, the API and the mechanisms behind each quality attribute. For the
offline design in detail see [OFFLINE_AND_SYNC.md](OFFLINE_AND_SYNC.md); for adding a learning activity see
[ADDING_AN_ACTIVITY.md](ADDING_AN_ACTIVITY.md).

## Contents

- [Physical view](#physical-view)
- [Layers (development view)](#layers-development-view)
- [Modules (logical view)](#modules-logical-view)
- [API and access control](#api-and-access-control)
- [Key mechanisms](#key-mechanisms)
- [Two design modes](#two-design-modes)
- [Performance measurements](#performance-measurements)

## Physical view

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
  subgraph Server["Node.js server"]
    MW["authenticate → requireRole → ownsStudent"] --> CT["controllers (zod)"] --> SV["services<br/>mastery, progress, content, sync"]
    SV --> DB[("Prisma → SQLite")]
    MEDIA["/media: images, audio, uploads"]
  end
  UI -- "GET /api/me/bundle" --> MW
  SM -- "POST /api/sync" --> MW
  Portal -- "/api/students, /mastery, /content, /admin" --> MW
  SW -. "cache-first" .-> MEDIA
```

- **Frontend:** React 18 + Vite + Tailwind CSS, delivered as a PWA. In development the Vite server proxies `/api` and
  `/media` to the backend, so the browser only talks to one origin.
- **Backend:** Node.js + Express 5 REST API in TypeScript. Prisma with SQLite in development; switching to PostgreSQL
  means changing the `provider` in `backend/prisma/schema.prisma` and `DATABASE_URL`.
- **Tablet storage:** IndexedDB (Dexie.js) for records and the per-child bundle; the service worker (Workbox) for the
  app shell, pictures and recordings.

## Layers (development view)

```
backend/
  prisma/            schema.prisma, migrations, seed.ts, seed-data/*.json  (content is data, not code)
  media/             images/, avatars/, audio/<voice pack>/, uploads/
  src/
    routes/          URL -> middleware chain -> controller  (routes/index.ts = access-control map)
    middleware/      authenticate -> requireRole -> ownsStudent, errorHandler, upload (multer, in memory)
    controllers/     validate input (zod), call a service, send JSON
    services/        business rules: masteryRule (the pure rule), masteryService (Mastery Bridge),
                     progressReport (pure dashboard rules), progressService, contentService, adminService,
                     studentService, bundleService, mediaStore (upload type check + saving)
    sync/            POST /api/sync: sessions, answers and AAC sentences from the tablet
    models/          roles, request schemas (auth, student settings, content, admin)
  tests/             API and rule tests (Vitest + Supertest, own throwaway database)
frontend/src/
  app/               router (lazy staff routes), RequireRole, AuthProvider, ProfileProvider, child home
  components/        shared UI: CardTile, CalmButton, useCalmTap, HoldButton, ChildTopBar, ChildAvatar,
                     AnimalAvatar, HomeBackground, Mascot, staffUi, StaffLayout, theme.css (both design modes)
  features/          one folder per proposal module
    auth/            picture login, staff login
    learning/        LearningEngine, activity plug-in contract + registry, activities/<plug-in>/, errorless
    aac/             CommunicationBoard, SentenceStrip, boardLayout, sentence, BoardEditor (teacher)
    mastery/         ApprovalQueue, masteryText
    rewards/         StarTotal, StarTray, AllDone, starRules
    progress/        TeacherDashboard, StudentsPage, ReportsPage, StudentPage, ProgressReport, charts,
                     classOverview (class figures)
    profile/         SettingsForm + settingsRules, UnitAssignment
    content/         ContentBuilder: CardForm, UnitForm, CardLibrary, VoiceRecorder, PhotoPicker
    admin/           AdminHome: TeachersPanel, StudentsPanel
  services/          apiClient, audioService, recordWriter, offlineStore (Dexie), syncManager, pwa,
                     childBundle, imagePreloader, perfLog, staffLive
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
| `GET /api/me/bundle` | child (own data) | everything one tablet needs: settings, units, board, voice pack, star total |
| `POST /api/sync` | child (own data) | queued sessions, answers and sentences from the tablet |
| `GET /api/students`, `GET /api/students/:id` | teacher (own), admin | student list and profile |
| `PATCH /api/students/:id/settings` | teacher (own), admin | change some sensory settings |
| `PUT /api/students/:id/units` | teacher (own), admin | the full list of assigned units |
| `GET /api/students/:id/progress?days=` | teacher (own), admin | the progress report |
| `GET/POST /api/students/:id/board-cards`, `DELETE …/:cardId` | teacher (own), admin | the child's board |
| `GET /api/mastery/suggestions` | teacher (own), admin | the approval queue |
| `POST /api/mastery/suggestions/:id/approve` / `reject` | teacher (own), admin | Approve / Keep practising |
| `GET /api/content/library` | teacher, admin | units, folders, cards with their recordings |
| `POST /api/content/units` | teacher, admin | new unit |
| `POST /api/content/cards` (multipart) | teacher, admin | new card: `image`, `wordAudio`, `promptAudio` |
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
  transaction. Deciding twice gets 409. **Keep practising** keeps the card off the board; it is suggested again only
  after the child practises it in a new session that still meets the rule.

### Communication board

- **Positions never move** (`frontend/src/features/aac/boardLayout.ts`): grid size from the profile, cards in unlock
  order, every page padded to the full grid with empty slots, folders only shown when they hold a card. A new card is
  always added after the existing ones.
- The grid is sized from the space left on screen, and pictures shrink to fit their labels (`CardTile fill`), so the
  layout never scrolls or shifts.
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
- A teacher's new card is a `Card` row plus files in `backend/media/uploads/`, and a recording is an `AudioClip` in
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

## Two design modes

The UI has two looks for two very different user groups (`frontend/src/components/theme.css`).

**Child screens: calm.** Nunito font, warm pastels, ≥ 64 px targets, no hover effects, no looping animation, no charts.

- Every child screen has the same top bar: picture, name and star total (`ChildTopBar.tsx`). The adult-only
  hold-for-home and hold-to-log-out buttons need a 1.2 s press, shown by a filling ring (`HoldButton.tsx`).
- A child without a photo gets an illustrated animal chosen from their id, so it never changes (`avatarChoice.ts`).
  The login tiles show no stars: the screen is public, and stars are a personal reward, not a score to compare.
- Home: with **Background pictures** on (a sensory setting), soft clouds and hills sit at the edges only, never behind
  a tile or text (`HomeBackground.tsx`).
- Learn: "Task X of 5", a prompt panel with a labelled Replay button, the target word highlighted (accent blue,
  extra bold, underlined; only when labels are on), stars labelled "This session". Talk is reached from home only.
- Talk: strip chips with a remove button each (48 px, the one target under 64 px, so six fit), Clear and Speak, a
  "Core words" panel, folder tabs with icons in a 16rem column beside the grid.
- One side margin on every child screen (`child-gutter`): at least 2rem, more where a device's safe area needs it.
- All motion stops when the profile has animations off or the device asks for reduced motion.

**Teacher and admin portal: SaaS dashboard.** Inter font and a neutral palette: the same token names are redefined
inside `.staff-theme`, so staff components change look without touching child screens.

- Sidebar navigation; the top bar says when the screen last got data ("Live · 14:32") and when the browser is
  offline. It never claims "all tablets synced": the server cannot see records still waiting on a tablet.
- Staff pages load as separate chunks, and the charts library is not precached, so a child's tablet never downloads
  it.
- Contrast ratios of every colour are listed in the `theme.css` header; all pass WCAG AA.

## Performance measurements

In development, the browser console prints a line for every card tap, e.g.
`[perf] match: correct: tap→audio 0.8 ms, tap→paint 9.8 ms`; `__echolinkTimings.summary()` prints p50/p95. On a tablet
with the production build, run `localStorage.setItem('echolink.perf', '1')` in its console first.

| Measured (Chrome, built app) | Tap → audio | Tap → screen |
|---|---|---|
| Learn: card | 0.4–9.4 ms | 8.2–14.7 ms |
| Talk: core and board cards | 1.0–2.6 ms | 9.3–14.1 ms |
| Talk: Speak (sentence) | 0.6–0.8 ms | 9.2–14.0 ms |

Target: under 100 ms. Every picture and recording of a session or board is preloaded and decoded before the first
tap, so a tap only has to start an already-decoded sound.
