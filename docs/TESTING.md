# Tests

```bash
npm test             # backend + frontend (Vitest)
npm run typecheck    # TypeScript, both workspaces
```

476 tests: 265 backend (Vitest + Supertest against the real Express app) and 211 frontend (Vitest; IndexedDB tests use
fake-indexeddb). The backend tests use their own throwaway database (`backend/prisma/test.db`), rebuilt from the
migrations on every run, and their own uploads folder (`backend/tests/.uploads/`). They never touch the development
data.

The same backend tests also run on **PostgreSQL**, the production database: `npm run test:postgres -w backend` with
`TEST_DATABASE_URL` set to a throwaway database (it is wiped), e.g. a Neon branch. See
[DEPLOYMENT.md](DEPLOYMENT.md#running-the-tests-on-postgresql).

## Backend (`backend/tests/`)

- **`roleChecks.test.ts`**: RBAC. A child token gets 403 on every teacher/admin endpoint, staff tokens get 403 on child
  endpoints, a missing or bad token gets 401, another teacher gets 404 on every `/students/:id/...` route for Adam, and
  a deactivated account is locked out at once.
- **`sync.test.ts`**: the sync endpoint. Re-sending a batch stores it once (idempotent); an answer that arrives before
  its session is retried later; "first-try correct" and stars are decided by the server; a child can't write into
  another child's session; a scripted demo plan is used once.
- **`masteryRule.test.ts`**: the mastery rule on its own. 3 of 3 passes; 2 of 2 is not enough evidence; 2 of 3 fails
  at 80% but passes at 60%; only the last 3 sessions count; answers after a hint are not first-try correct; a card asked
  twice in one session counts twice.
- **`builtInPictures.test.ts`**: EchoLink's own pictures: the same one for a word in Learn, Talk, the content library, the
  board editor and reports; never in place of a teacher's photo; card ids and stored addresses unchanged;
  every old ARASAAC address returns the new picture and no ARASAAC file can be reached.
- **`builtInAudio.test.ts`**: Malay recordings on a database seeded before they existed: every built-in word, question and
  phrase has one; a recording in the database comes first; never for a teacher's own card.
- **`mastery.test.ts`**: the Mastery Bridge through the API, replaying Section 5 steps 3–5. No suggestion while the
  session is running, exactly one (apple) when it ends, none twice on re-sync; another teacher can't see or approve it
  (404); approving puts apple on the board after the existing cards; deciding twice gets 409; "Not yet"
  re-suggests only after new practice; AAC sentences sync idempotently.
- **`levelRule.test.ts`** and **`levels.test.ts`**: moving up a level. 12 of 15 is enough, 11 is not; exactly the last 3
  sessions, all at the current level; nothing above the highest level; only suggested, never changed by itself; kept up to
  date or withdrawn after newer sessions; "Move up" changes one level once; "Not yet" waits for 3 new sessions; another
  teacher gets 404 and a child 403.
- **`teacherTools.test.ts`**: settings reach the child's bundle; a partial change keeps the rest; volume never above
  the maximum; invalid values and unknown fields get 400; background pictures default on; unit assignment; board cards
  (added at the end, never moved, core cards refused, pending suggestion approved), removing them; the progress report
  and its `?days=` filter; the child's star total matches the teacher's.
- **`progressReport.test.ts`**: the report rules. First-try accuracy, hints (and strong hints), median response time,
  accuracy per unit, newest sessions first, AAC most-used cards and multi-word sentences, and "no data" as null.
- **`content.test.ts`**: uploads checked by their bytes (HTML/SVG disguised as a picture refused, no file saved;
  oversized files 413); a new card with recordings reaches the bundle; duplicate names 409; only the maker or an admin
  can re-record; a replaced recording's old file is deleted. Editing and deleting a card (same rule; never the core
  row): the id and board place stay; a deleted card leaves the library, Learn and Talk, while reports and answers saved
  offline still work. Talk categories: added at the end, only an empty one can be deleted.
- **`admin.test.ts`**: create a teacher who can log in; duplicate email 409, short password 400; deactivate /
  reactivate at once; password reset; enrolling a student; moving a student between teachers; a deactivated or
  non-teacher account can't be assigned; enrolling works when the picture storage is down.
- **`avatarAnimals.test.ts`** and the avatar tests in `admin.test.ts`: seeded children keep the animal named in the
  seed data (Adam a cat, Siti a dog) after every reset; a newly enrolled child gets an animal no other child has yet,
  stored with them and the same everywhere they appear; backend and frontend know the same animals.
- **`deployment.test.ts`**: the production setup. Seed passwords: local development keeps the demo passwords;
  production takes SEED_TEACHER_PASSWORD / SEED_ADMIN_PASSWORD, refuses to seed without them (or with under 12
  characters), and the seeded accounts really get them. `/api/health` is public and checks the database; with
  `SERVE_FRONTEND` the built app is served for app routes (never cached) while `/api` and `/media` errors stay JSON
  404s, hashed assets are cached for a year, and the server refuses to start without a built app; malformed JSON gets
  400; production settings are refused with the development JWT secret, no database URL or missing Cloudinary keys;
  the PostgreSQL schema matches the SQLite one; both storage providers (local disk, and Cloudinary through a fake HTTP
  client: request signing, resource type per file kind, never sending the secret, deleting only its own files, a
  failed upload as a 502).

## Frontend (`frontend/src/**/*.test.ts`)

- **`services/syncQueue.test.ts`**: the offline store and sync queue, against an in-memory IndexedDB and a fake
  `/api/sync` with the real server's rules. Saved on the tablet at once, even offline; uploaded in order once online;
  kept through a 500 error and a lost reply; out-of-order answers retried; saving again updates in place; each child's
  records go up with their own token; a refused token keeps the records; an invalid record is parked without
  blocking the others; parked after 20 refusals, never deleted; one upload at a time.
- **`features/aac/aac.test.ts`**: board grid sizes, fixed card positions, paging, folders, the sentence strip (adding,
  removing one chip).
- **`features/aac/boardArrangement.test.ts`**: screen sizes. Every size in the test matrix (320 × 568 to 3840 × 2160,
  portrait and landscape, 200% zoom) gets the expected layout; CSS and JavaScript use the same media queries; on every
  size and every grid (2 × 2, 2 × 3, 3 × 3) the strip chips, core cards and grid columns are at least 64 px; phones get
  fewer strip slots; the core row goes 3 + 2 only when 5 don't fit; the page buttons move below the grid only when the
  grid needs the width; a grid that doesn't fit shows fewer cards per page (3 × 3 as 2 × 3, never fewer than 4, never
  more than the teacher's grid) and the teacher's grid where it fits; a full phone strip takes no more cards.
- **`features/learning/errorless.test.ts`**: the errorless protocol always ends in success.
- **`features/learning/LearnCard.test.tsx`**: "Show the word". After: the word is nowhere on the page (text or accessible
  name) before the right answer, then only that word; Always; Never; long words fit the card.
- **`features/learning/activities/numbers/numbers.test.tsx`**: Numbers levels 1 to 5: every number or a different sum each time, guessing by
  place or size stays below 80%, the right question and sum in English and Malay, dots after one wrong tap, glow after two, counting aloud, Malay words, and that every
  picture and recording exists.
- **`services/tabletChildren.test.ts`**: who can log in without a connection: each child who has used the tablet, never a
  teacher or admin; a child who is no longer in the server's list is forgotten.
- **`services/speechVoice.test.ts`**: the device voice for a text without a recording: Malay, then Indonesian, then the normal voice.
- **`services/serverReady.test.ts`**: what counts as "the server is waking up" (also a host that blocks us), waiting until it is
  ready, and asking less often after a minute.
- **`components/wakingSteps.test.ts`**: the waiting page: when each flower opens, how high the sun is, when "Try again" shows.
- **`features/learning/activities/pictureMatching/pictureMatching.test.ts`**: question planning (levels 1 and 2,
  automatic or 2/3/4 pictures, no repeats in a row, scripted plan; at level 1, always tapping the fruit, or the same
  side, stays below 80%) and first-try scoring.
- **`features/mastery/masteryText.test.ts`**: the wording of the approval suggestion.
- **`features/mastery/ApprovalQueue.test.tsx`**: words and levels in one list, and that each button decides its own row.
- **`features/progress/classOverview.test.ts`**: dashboard figures (week starts Monday, pooled accuracy, daily trend,
  sessions per day, activity feed) and the Students table search and sort.
- **`features/progress/progress.test.ts`**: "no data" shows as "–", rounding, "needs practice first" order.
- **`features/profile/profile.test.ts`**: the settings form (volume ≤ maximum, only changed fields are sent,
  background pictures default on).
- **`features/content/content.test.ts`**: recording format per browser, file extensions, photo scaling to 800 px.
- **`components/useCalmTap.test.ts`**: the 300 ms repeat-tap guard.
- **`components/holdGesture.test.ts`**: the press-and-hold adult buttons.
- **`features/rewards/AllDone.test.tsx`** (jsdom): "All done" is shown and spoken exactly once, also when the screen
  re-renders with a new speak function (the child's data reloading after the upload, the cause of the old double
  "All done") and under React StrictMode.
- **`features/rewards/celebrate.test.ts`** (jsdom): the reward takes under 800 ms and fits inside the pause before the
  next question; without motion (animations off / reduced motion) the counter updates at once and nothing moves; with
  motion one star flies, the counter counts once on arrival and pops once.
- **`features/content/PhotoPicker.test.tsx`** (jsdom): the upload area is a keyboard-reachable button (Enter opens the
  file picker); "Take photo" and "Choose from device"; a wrong file type and a file over 20 MB are explained next to
  the area.
- **`components/avatar.test.ts`**: photo or animal; the animal stored with the child is used whatever their id (so the
  same after a database reset), with the id only as a fallback for older data.

## Checks done in a real browser

Beyond the unit tests, each phase was checked in Chrome (and WebKit for iPad profiles) against the built app on a
separate database: the full Section 5 demo, offline mode and tap-to-feedback timing. See
[ARCHITECTURE.md](ARCHITECTURE.md#performance-measurements).

**Screen sizes.** An automated audit (Playwright) opens all 18 screens (picture login, home, unit picker, Learn with 3
and 4 cards, All done, Talk with 2 × 2, 2 × 3 and 3 × 3 boards, and the nine staff pages) at 20 sizes: 320 × 568,
360 × 640, 390 × 844, 412 × 915 and the same phones in landscape; 768 × 1024, 820 × 1180, 1024 × 1366 and landscape;
1366 × 650; 1280 × 800; 1920 × 1080; 2560 × 1440; 3840 × 2160; and 1280 × 800 at 200% zoom. Phone and iPad sizes are
checked in WebKit (Safari's engine) too. On every screen and size it checks: no horizontal scrolling, nothing past a
screen edge, no cut-off text, child targets at least 64 px (strip remove buttons 48 px), staff targets at least 24 px,
no overlapping controls, no layout shift (CLS) while loading, and on child screens nothing below the fold and no area
that scrolls. Every screen passes at every size.
