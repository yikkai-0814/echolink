<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.svg">
    <img alt="EchoLink: calm vocabulary learning and picture communication for children with autism" src="docs/assets/banner-light.svg" width="100%">
  </picture>
</p>

<p align="center">
  A calm vocabulary learning and picture communication (AAC) web app for children with autism at PPDK USM:<br>
  children <b>learn</b> a word through gentle picture matching, then <b>use</b> it to speak on their own communication board.
</p>

<p align="center">
  <img alt="React 18" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white">
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white">
  <img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="React Router 7" src="https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white">
  <img alt="Recharts 2" src="https://img.shields.io/badge/Recharts-2-22B5BF">
  <img alt="Dexie.js 4 (IndexedDB)" src="https://img.shields.io/badge/Dexie.js_(IndexedDB)-4-5B6BD5">
  <img alt="Workbox 7 (PWA)" src="https://img.shields.io/badge/Workbox_(PWA)-7-5A0FC8?logo=pwa&logoColor=white">
  <br>
  <img alt="Node.js 20 or newer" src="https://img.shields.io/badge/Node.js-20%2B-5FA04E?logo=nodedotjs&logoColor=white">
  <img alt="Express 5" src="https://img.shields.io/badge/Express-5-5A6270?logo=express&logoColor=white">
  <img alt="Prisma 6" src="https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white">
  <img alt="SQLite 3 (development)" src="https://img.shields.io/badge/SQLite-3_(dev)-003B57?logo=sqlite&logoColor=white">
  <img alt="PostgreSQL 17 (production, Neon)" src="https://img.shields.io/badge/PostgreSQL-17_(Neon)-4169E1?logo=postgresql&logoColor=white">
  <img alt="Hosted on Render" src="https://img.shields.io/badge/hosted_on-Render-4351E8?logo=render&logoColor=white">
  <img alt="Cloudinary (uploads)" src="https://img.shields.io/badge/uploads-Cloudinary-3448C5?logo=cloudinary&logoColor=white">
  <img alt="Zod 4" src="https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white">
  <img alt="JWT (jsonwebtoken 9)" src="https://img.shields.io/badge/JWT-jsonwebtoken_9-D63AFF?logo=jsonwebtokens&logoColor=white">
  <img alt="Vitest 3" src="https://img.shields.io/badge/Vitest-3-6E9F18?logo=vitest&logoColor=white">
  <img alt="Supertest 7" src="https://img.shields.io/badge/Supertest-7-4B5563">
  <img alt="483 tests passing" src="https://img.shields.io/badge/tests-483_passing-2E6B4A">
</p>

## Contents

- [Try it live](#try-it-live): test accounts, how to use it, a 5-minute demo, tips
- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Quality attributes](#quality-attributes)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Known issues / TODO](#known-issues--todo)
- [Credits and licences](#credits-and-licences)
- [Team](#team)
- [Course](#course)

## Try it live

### **[echolink-t9c0.onrender.com](https://echolink-t9c0.onrender.com)**

> [!NOTE]
> The live site runs on a free server that **sleeps when nobody has used it for 15 minutes**. The first visit after
> that can take **up to a minute** while it wakes up; after that it is fast. Open it a minute before a demo.

### Test accounts

| Role | How to log in | Live site | Local (`npm run dev` / `preview`) |
|---|---|---|---|
| Child | tap **Adam** or **Siti** on the picture login screen | no password | no password |
| Teacher | **Staff** (bottom right) → `teacher@echolink.test` | in the group's report | `teacher123` |
| Admin | **Staff** (bottom right) → `admin@echolink.test` | in the group's report | `admin123` |

This repository and the live site are public, so the live teacher and admin passwords are not written here. Lecturers
find them in the group's report; testers get them from the team. Changing them: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#live-passwords).

Adam is the child from Proposal Section 5 (low volume, Learn level 2 with 3 pictures, 2 × 2 board, names on, Fruit unit, two
earlier Fruit sessions with "apple" right the first time). Siti uses Bahasa Melayu, a 2 × 3 board and animations off.
Cikgu Aina (the teacher) teaches both.

### How to use EchoLink

#### Child

<img src="docs/screenshots/12-phone-talk.png" alt="The Talk board on a phone: core words, the Food and Drinks category, water and milk" width="200" align="right">

1. **Log in:** tap your own picture on *Who is here today?*.
2. **Learn:** tap **Learn**. Listen to *"Find the banana"* and tap the right picture. A right answer
   turns the card over to show its word and earns a star; tap **Next** to go on. A wrong tap makes the card sway and
   the question repeats; after a second wrong tap the right card glows. After five pictures: *All done!*
3. **Numbers:** tap **Numbers**. Five levels: know 1 to 5, count to 5, numbers 6 to 10, add with pictures, take away
   with pictures. Tapping a picture counts it aloud. The hints, stars and **Next** work as in Learn.
4. **Talk:** tap **Talk**. Tap **I want**, then a picture (e.g. **water**): each word is spoken and added to the
   sentence strip. Tap **Speak** to hear the whole sentence; **Clear** empties the strip. Categories hold the cards the
   child has learned; the core words (*I want, Help, Toilet, More, Stop*) are always in the same place.
5. **Adults only:** **Hold for home** and **Hold to log out** work only when held for 0.7 seconds (a ring fills
   and the label says *Keep holding…*). A short tap just shows a hint, so a child can't leave by accident.

<br clear="right">

#### Teacher

<img src="docs/screenshots/14-student-settings.png" alt="A student's sensory settings and unit assignment" width="320" align="right">

1. **Log in:** on the picture login screen tap **Staff** (bottom right).
2. **Dashboard:** this week's figures, accuracy and sessions charts, most used words and recent activity.
3. **Waiting for your approval** (on the dashboard): when a child's first-try accuracy for a word over its last 3 sessions
   reaches their mastery threshold (80% by default) at Learn level 2, the word appears here. **Add to board** puts the card on the child's Talk board; **Not yet** leaves it in Learn. A child who is ready for the next Learn or Numbers level appears here too, with **Move up** or **Not yet**.
4. **Student progress:** **Students** → a child → *Progress*: Learn and Numbers levels, accuracy per session and per word, hints, response
   time, sentences spoken. **Reports** prints a summary for every child.
5. **Sensory settings:** the child's page → *Settings*: volume and its maximum, animations, names in Talk, background
   pictures, language, pictures to choose from and when the word shows in Learn, cards on each page, mastery → **Save settings**.
6. **Units:** on the same tab, tick the units the child practises → **Save units**.
7. **A new card:** **Content library** → **New card**: **Take photo** or **Choose from device** (or drag a photo onto
   the box), type the name, pick the Talk category and unit, record the word and the question in your own voice with
   the microphone button (**Play** to check), then **Save card**.
8. **Change or delete a card:** choose it in the **Content library** → **Edit card** or **Delete card** (your own cards; an admin can
   change every card except the five core words). **Talk categories** adds, renames or deletes the tabs in Talk (up to 8), such as *Numbers*.

<br clear="right">

#### Admin

<img src="docs/screenshots/11-admin.png" alt="Admin: teachers and students" width="320" align="right">

1. Log in with the admin account (same login page as teachers).
2. **Teachers:** **Add teacher** with a name, email and first password; **Reset password** or **Deactivate** later.
3. **Enrol a student:** *Students* → **Enrol student**: a name and an optional picture: one of eight animals or a photo (with none, the child gets an animal automatically),
   and their teacher.
4. **Move a student:** change the *Teacher* next to the student. A teacher only ever sees their own students.

<br clear="right">

Full step-by-step guide with what to look for at each step: [docs/USER_GUIDE.md](docs/USER_GUIDE.md).

### Demo in 5 minutes

Proposal Section 5 on the live site. Use two windows (or two devices): the child's tablet and a teacher window. Start
from fresh demo data (see the tips below).

| Step | What to do |
|---|---|
| **1. Configuration** | Teacher: **Students** → **Adam** → *Settings*. Show low volume, Automatic pictures (3 at level 2), 2 × 2 board, names on, Fruit assigned (change one to show it saves). |
| **2. Child login** | Tablet: tap **Adam**. Only Fruit is under Learn, and only his own board is under Talk. |
| **3. Practice** | **Learn** → *"Find the banana"*: tap orange (it sways, *"Let's try again"*), then banana. Then grape, **apple**, orange, papaya, each right the first time (the card turns over, a star). |
| **4. Mastery Bridge** | *All done!* (4 of 5 first time). Teacher dashboard: **apple**, *"3 of 3 first try"* → **Add to board**. |
| **5. Communicate** | Tablet: **Home** → **Talk**. Apple is now in *Food & Drinks*. **I want** + **apple** → **Speak** → *"I want apple"*. |
| **6. Offline** | See below: **I want** + **water** → **Speak** with no connection; the sentence reaches the teacher once the tablet is back online. |

**Trying offline mode on a phone or tablet:**

1. Open the live site on the device **while it is online**, tap **Adam** and wait about a minute on the home page. The
   app and all of Adam's pictures and recordings are now saved on the device. Do the same for every child who will use it. (Optional: *Add to Home Screen*, below.)
2. Turn on **Airplane Mode**.
3. On **Talk**, tap **I want** + **water** → **Speak**: the recording plays at once. Every child screen
   shows *"Offline mode"* at the top: the work is saved on the tablet and sent later. The app even starts again with no connection, and
   another child who has used this device can log in.
4. Turn Airplane Mode off: within a few seconds the home screen says *"Back online"* and *"All saved"*, and the teacher's *Progress* tab
   for Adam shows *"I want water"* within 15 seconds.

### Tips

- **Install it as an app:** on an iPad or iPhone open the site in Safari → **Share** → **Add to Home Screen**; on
  Android in Chrome → **⋮** → **Add to Home screen** / **Install app**. It then opens full screen, like an app, and
  works offline.
- **Devices:** made for **tablets** (landscape or portrait) and **classroom smartboards**; teachers often use a laptop.
  **Phones** are supported too: the screens rearrange so everything fits and every button stays at least 64 px.
- **Demo data:** the live demo data is reset by the maintainers (steps in
  [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#resetting-the-production-data)); the first Learn session after a reset is
  the scripted Section 5 order. Locally, `npm run db:reset` does the same. Please don't enter real children's data.

## Overview

EchoLink is a prototype for the Pusat Pemulihan Dalam Komuniti (PPDK) at Universiti Sains Malaysia. It serves
minimally verbal and early-verbal **children with autism spectrum disorder (ASD)**, and the special education
**teachers and therapists** who set up and follow their learning.

Most tools treat vocabulary practice and communication boards as separate apps. EchoLink joins them into one closed
loop, so a word a child has learned becomes a word they can use to ask for things:

```mermaid
flowchart LR
  A["Learn<br/>calm picture matching"] --> B["Confirm mastery<br/>≥ 80% right first time<br/>over 3 sessions"]
  B --> C["Unlock to board<br/>teacher approves"]
  C --> D["Talk<br/>I want + apple"]
  D -. "new words to learn" .-> A
```

Design principles: **predictable** (fixed layouts, cards never move), **low sensory load** (muted colours, no
background music, no harsh sounds), **errorless learning** (hints guide the child to success), and **teacher in
control** (no card reaches a board without a teacher's approval). It also keeps working with no Wi-Fi.

## Features

**For the child (calm, tablet-first, also on phones and smartboards)**

- Picture login: tap your own photo or illustrated animal; no typing.
- Learn: *"Find the banana"* with 2–4 picture cards, a replay button, a calm chime and a star for success.
- Numbers: know, count, add and take away with pictures, in five levels.
- Errorless help: a wrong tap makes the card sway and the prompt repeat; a second one fades the others and makes the
  right card glow.
- Talk: a fixed core row (*I want, Help, Toilet, More, Stop*), up to eight categories with only unlocked cards, and a sentence strip
  that speaks the whole sentence from each card's recording.
- English and Bahasa Melayu; a personal sensory profile (volume limit, animations, grid size, labels, background).
- Works offline: every answer and sentence is saved on the tablet and uploaded when the connection returns; a clear
  *"Offline mode"* message shows on every child screen.

**For teachers and admins (dashboard)**

- Dashboard with this week's figures, accuracy and session charts, words and levels waiting for approval, and recent activity.
- A Learn level and a Numbers level for each child: the app suggests the next one, only the teacher changes it.
- Students table with search and sorting; per-student progress (accuracy per word, hints, response time, AAC use).
- Sensory settings, unit assignment and the child's board, per student.
- Content library: add, edit and delete cards with a photo and the teacher's own recorded voice; new units; Talk categories.
- Printable reports; admin user management (teachers, enrolment with an animal picture or a photo, deactivation).
- Role-based access: each teacher sees only their own students.

## Screenshots

Captured from the built app with sample data on 28 and 29 December 2026: child screens at tablet size (1180 × 820), one phone,
and staff pages 1280 px wide.

### Child screens

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/01-picture-login.png" alt="Picture login: Who is here today? with the children's pictures" width="100%"><br><b>Picture login</b><br><sub>Tap your picture to start.</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/02-child-home.png" alt="Child home: a greeting for Adam with the star total, and the Learn, Numbers and Talk tiles" width="100%"><br><b>Home</b><br><sub>Learn, Numbers and Talk, always in the same place.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/03-learn-question.png" alt="Learn: Find the banana with orange, banana and grape cards" width="100%"><br><b>Learn: a question</b><br><sub>The word is only heard; it shows after the right answer.</sub></td>
    <td valign="top"><img src="docs/screenshots/04-learn-hint.png" alt="Learn: after two wrong taps the other cards fade and banana glows" width="100%"><br><b>Learn: errorless hint</b><br><sub>After a second wrong tap, the right card glows.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/13-learn-correct.png" alt="Learn: the right card in the middle shows its word, banana, with the first star filled and the Next button" width="100%"><br><b>Learn: a right answer</b><br><sub>The card turns over to show its word, and a star fills.</sub></td>
    <td valign="top"><img src="docs/screenshots/05-all-done.png" alt="All done, Adam! with the stars of this session over a calm meadow" width="100%"><br><b>All done</b><br><sub>A calm, clear end to every session.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/16-numbers-count.png" alt="Numbers level 3: nine oranges to count and the numbers 8, 9 and 10" width="100%"><br><b>Numbers: counting</b><br><sub>Tapping a picture counts it aloud.</sub></td>
    <td valign="top"><img src="docs/screenshots/17-numbers-add.png" alt="Numbers level 4: four apples plus one apple, with 4 + 1 = 5 after the right answer" width="100%"><br><b>Numbers: adding</b><br><sub>The sum shows after the right answer.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/06-talk-board.png" alt="Talk board with I want and water in the sentence strip, core words and the Food and Drinks category" width="100%"><br><b>Talk board</b><br><sub>Core words, categories, and the sentence strip.</sub></td>
    <td valign="top" align="center"><img src="docs/screenshots/12-phone-talk.png" alt="The Talk board on a phone: Clear and Speak in the top bar, the strip, core words, category tabs and the grid" width="56%"><br><b>Talk board on a phone</b><br><sub>Every screen rearranges to fit; all buttons stay at least 64 px.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/18-waking-up.png" alt="Waking up: the sun rises over a meadow with five flower buds" width="100%"><br><b>Waking up</b><br><sub>While the free server starts, the sun rises and five flowers open.</sub></td>
    <td valign="top"><img src="docs/screenshots/19-talk-categories.png" alt="Talk board with two categories, Food and Drinks and Numbers, and the sentence I want two milk" width="100%"><br><b>Talk categories</b><br><sub>Teachers can add their own, here Numbers.</sub></td>
  </tr>
</table>

### Teacher & admin portal

<table>
  <tr>
    <td colspan="2" valign="top"><img src="docs/screenshots/07-teacher-dashboard.png" alt="Teacher dashboard: Adam knows apple and Siti is ready for Numbers Level 2, waiting for approval, with accuracy, sessions, Talk and recent activity" width="100%"><br><b>Dashboard</b><br><sub>Words and levels waiting for the teacher, this week's figures and recent activity.</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/08-students.png" alt="Students table with search and sortable columns" width="100%"><br><b>Students</b><br><sub>Search, and sort by units, levels, accuracy, last active or stars.</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/09-student-progress.png" alt="Student progress page with the Learn and Numbers levels and the accuracy chart" width="100%"><br><b>Student progress</b><br><sub>Levels, and accuracy per session against the mastery threshold.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/14-student-settings.png" alt="A student's sensory settings and assigned units" width="100%"><br><b>Sensory settings</b><br><sub>Per child: volume, animations, labels, grid, language, units.</sub></td>
    <td valign="top"><img src="docs/screenshots/15-new-card.png" alt="New card form: the photo upload area with Take photo and Choose from device, and the voice recording buttons" width="100%"><br><b>New card</b><br><sub>Tap, take or drag a photo; record your own voice.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/10-content-library.png" alt="Content library with all cards, the unit filter and the Talk categories button" width="100%"><br><b>Content library</b><br><sub>Every card in one place, by unit; choose one to edit or delete it.</sub></td>
    <td valign="top"><img src="docs/screenshots/11-admin.png" alt="Admin user management: students with their teachers" width="100%"><br><b>Admin</b><br><sub>Teacher accounts and student enrolment.</sub></td>
  </tr>
</table>

## Architecture

A React PWA talks to an Express REST API; Prisma stores everything in SQLite on a laptop and in PostgreSQL (Neon) in
production, where uploaded pictures and recordings go to Cloudinary (or into the database if Cloudinary refuses them). On the
tablet, a service worker caches the app, pictures and recordings, and IndexedDB holds every record until the server
has it.

```mermaid
flowchart LR
  subgraph Tablet["Child tablet (PWA)"]
    UI["Learn, Numbers and Talk"] --> Q[("IndexedDB<br/>sync queue")]
    SW["Service worker<br/>app + media cache"]
  end
  subgraph Staff["Teacher / admin browser"]
    P["Dashboard and portal"]
  end
  subgraph API["Express REST API"]
    MW["authenticate → requireRole → ownsStudent"] --> S["controllers → services<br/>mastery · progress · content · sync"]
  end
  Q -- "POST /api/sync" --> MW
  UI -- "GET /api/me/bundle" --> MW
  P -- "/api/students · /mastery · /levels · /content · /admin" --> MW
  S --> DB[("Prisma<br/>SQLite (dev) · PostgreSQL (prod)")]
```

| Layer | What lives there |
|---|---|
| Presentation | child screens (calm mode) and the teacher/admin portal (dashboard mode), in `frontend/src/features/` |
| Application | Receptive Learning Engine (activity plug-ins: Picture Matching and Numbers), Expressive AAC Engine, Mastery Bridge, level suggestions, rewards, progress, content, offline sync |
| Data | users and sensory profiles, learning content (cards, units, voice packs), progress and AAC records |

More detail:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): views, modules, the full API and access-control map, key mechanisms,
  the two design modes, performance measurements
- [docs/OFFLINE_AND_SYNC.md](docs/OFFLINE_AND_SYNC.md): offline storage and the sync queue, step by step
- [docs/ADDING_AN_ACTIVITY.md](docs/ADDING_AN_ACTIVITY.md): adding a learning activity as a plug-in
- [docs/CLASS_DIAGRAM.md](docs/CLASS_DIAGRAM.md): class diagrams of the app, the server and the data
- [docs/TESTING.md](docs/TESTING.md): what each test file checks

## Quality attributes

EchoLink is designed around **five quality attributes**. Each is written as a testable **quality attribute scenario** with
six parts, followed by the measured result. The table after them lists every mechanism, where it is in the code, and its
evidence. Paths are relative to the repository root; test files are described in [docs/TESTING.md](docs/TESTING.md).

### Scenario 1: Usability and accessibility

| Part | Description |
|---|---|
| **Source** | A child using the app without help. |
| **Stimulus** | Taps a wrong picture twice in the same question. |
| **Environment** | A Learn session in progress, on any screen from a 320-pixel phone to 4K. |
| **Artifact** | The Learn screen and its hint rules. |
| **Response** | First wrong tap: the question repeats. Second: the other cards fade and the right card glows. No failure message. |
| **Response measure** | The right card is highlighted after at most 2 wrong taps, and every card is at least 64 × 64 pixels. |
| **Architecture** | Errorless hint rules, kept separate from the screen. Each child’s profile sets volume, animations, language and number of pictures. |
| **Evidence** | `errorless.test.ts`, and a run of the built app at 7 screen sizes on 29 December 2026. |
| **Measured result** | The right card glowed after 2 wrong taps at all 7 sizes. The smallest card was 87 × 128 pixels. |

### Scenario 2: Performance

| Part | Description |
|---|---|
| **Source** | A child. |
| **Stimulus** | Taps a picture card. |
| **Environment** | A session is open and its media is loaded. Laptop browser, processor slowed four times. |
| **Artifact** | The Learn and Talk screens and the audio player. |
| **Response** | The app plays the sound and updates the screen. |
| **Response measure** | Sound starts and the screen changes within 100 ms, for every tap. |
| **Architecture** | A media preloader loads pictures and recordings before a session starts. Answers are saved in the background. |
| **Evidence** | Timing log (`perfLog.ts`) of 77 taps, not on a real tablet. |
| **Measured result** | At most 14 ms to sound and 29 ms to screen change. |

### Scenario 3: Fault tolerance (offline use)

| Part | Description |
|---|---|
| **Source** | The Wi-Fi network. |
| **Stimulus** | The connection drops, then returns. |
| **Environment** | Talk is open; the child has logged in online here before. |
| **Artifact** | Local storage, the sync queue and the sync API. |
| **Response** | The app keeps working, shows “Offline mode”, saves each sentence and sends it later. |
| **Response measure** | No sentence lost, none stored twice, and all sent within 10 seconds of reconnecting. |
| **Architecture** | A service worker stores the app on the device. A sync queue retries, and the server stores each record by its own ID. |
| **Evidence** | Offline runs with five sentences each, plus `syncQueue.test.ts` and `sync.test.ts`. |
| **Measured result** | 5 of 5 sentences stored once, in under 1 second (3 runs, app and server on one laptop). |

### Scenario 4: Security

| Part | Description |
|---|---|
| **Source** | A logged-in child, or a teacher of other students. |
| **Stimulus** | Requests staff data, or a student who is not theirs. |
| **Environment** | Normal operation, with a valid login. |
| **Artifact** | The REST API. |
| **Response** | The server refuses and returns no student data. |
| **Response measure** | Every staff address answers a child with 403, and another teacher’s student is “not found” (404). |
| **Architecture** | Authentication, then role-based access control (child, teacher, admin), then a check that the teacher owns the student. |
| **Evidence** | `roleChecks.test.ts` calls every teacher and admin address with a child’s login. |
| **Measured result** | 28 of 28 addresses refused the child (403). Another teacher’s student gave 404. |

### Scenario 5: Modifiability and extensibility

| Part | Description |
|---|---|
| **Source** | A developer. |
| **Stimulus** | Adds three levels to the Numbers activity. |
| **Environment** | Development time; levels 1 and 2 already work. |
| **Artifact** | The activity plug-ins and the Learning Engine. |
| **Response** | The levels are added in the Numbers plug-in and tested. |
| **Response measure** | No file of the Learning Engine or of Picture Matching changes, and all automated tests pass. |
| **Architecture** | Activities are plug-ins behind one interface. Cards and Talk categories are data, so teachers change them without code. |
| **Evidence** | Commit b81658d (Numbers levels 3 to 5) and the automated tests. |
| **Measured result** | 0 engine and 0 Picture Matching files changed. Three small edits were needed elsewhere. All 483 tests pass. |

### Mechanisms, code and evidence

| Quality attribute | Mechanism | Where (code) | Evidence |
|---|---|---|---|
| **Usability & low sensory load** | Calm palette (WCAG AA measured), no red for wrong answers, ≥ 64 px targets, gentle motion that switches off with the profile or OS setting | `frontend/src/components/theme.css`, `CalmButton.tsx`, `CardTile.tsx` | Contrast ratios in the `theme.css` header |
| | First tap acts at once; repeat taps within 300 ms ignored | `frontend/src/components/useCalmTap.ts` | `useCalmTap.test.ts` |
| | Card positions never move (fixed core row, fixed slots, new cards appended) | `frontend/src/features/aac/boardLayout.ts`, `CommunicationBoard.tsx` | `aac.test.ts` |
| | Errorless learning (sway + repeat, then fade + glow) | `frontend/src/features/learning/errorless.ts`, `useErrorlessPrompt.ts` | `errorless.test.ts` |
| | Per-child sensory profile applied app-wide (incl. background pictures) | `frontend/src/app/ProfileProvider.tsx`, `features/profile/SettingsForm.tsx`, `backend/src/models/studentSchemas.ts` | `teacherTools.test.ts`, `profile.test.ts` |
| | Adult-only actions need a 0.7 s hold, shown by a filling ring | `frontend/src/components/HoldButton.tsx`, `holdGesture.ts` | `holdGesture.test.ts` |
| | Two design modes: calm child screens, dashboard for staff | `frontend/src/components/theme.css` (`.staff-theme`), `ChildTopBar.tsx`, `StaffLayout.tsx` | Contrast ratios in the `theme.css` header |
| | Every screen from a 320 px phone to a 4K smartboard and at 200% zoom: one fixed board arrangement per size, all child targets ≥ 64 px, staff tables as cards on phones | `frontend/src/app/childLayout.ts`, `features/aac/boardArrangement.ts`, `components/StaffLayout.tsx` | `boardArrangement.test.ts`; audit of 18 screens × 20 sizes in Chrome and WebKit: no sideways scroll, nothing cut off, no layout shift ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#screen-sizes)) |
| **Performance (latency)** | Pictures and recordings preloaded and decoded before a session or board; Web Audio playback, TTS only as fallback | `frontend/src/services/audioService.ts`, `imagePreloader.ts`, `features/learning/LearningEngine.tsx` | Timing log (`perfLog.ts`), 77 taps in Learn and Talk: sound within 14 ms, screen within 29 ms (target < 100 ms), processor slowed four times, in a laptop browser |
| | Records saved without blocking the tap; media served from the device cache | `frontend/src/services/recordWriter.ts`, service worker in `frontend/vite.config.ts` | Offline runs in Chrome (recordings played offline) |
| | Staff pages and charts in separate lazy chunks, never run on the child screens | `frontend/src/app/router.tsx`, `frontend/vite.config.ts` | Build output |
| **Fault tolerance & availability** | Every record saved to IndexedDB at once; ordered, idempotent, retrying upload; nothing dropped on failure | `frontend/src/services/offlineStore.ts`, `syncManager.ts`, `recordWriter.ts` | `syncQueue.test.ts` (12 tests) |
| | App + media cached by a service worker; bundle stored per child | `frontend/vite.config.ts`, `frontend/src/services/pwa.ts`, `childBundle.ts` | [docs/OFFLINE_AND_SYNC.md](docs/OFFLINE_AND_SYNC.md); offline run on 29 December 2026: five sentences spoken offline, each on the server once after reconnecting |
| | Safe updates: each version is saved whole, charts included, and applied only at a safe moment; a tablet with an old version repairs itself; a calm error page instead of a blank one | `frontend/vite.config.ts`, `frontend/public/sw-rescue.js`, `frontend/src/services/pwa.ts`, `frontend/src/app/ErrorPage.tsx`, `backend/src/app.ts` | `deployment.test.ts` (missing files answer 404) |
| | Server: upsert by tablet id, out-of-order records retried, server-side scoring | `backend/src/sync/syncService.ts` | `sync.test.ts`, `mastery.test.ts` |
| | Production: a deploy goes live only after `/api/health` (incl. the database) answers; migrations run on start; unsafe settings stop the start | `render.yaml`, `backend/src/routes/index.ts`, `backend/src/config.ts` | `deployment.test.ts`; [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| | Uploads: when Cloudinary refuses a picture or recording, the database keeps it, so the card is still saved | `backend/src/services/storage/databaseStorage.ts` | `deployment.test.ts` |
| **Security & privacy** | RBAC chain on every route: `authenticate → requireRole → ownsStudent` | `backend/src/routes/index.ts`, `backend/src/middleware/` | `roleChecks.test.ts` (child token 403 on every staff endpoint) |
| | Teachers only see their own students (404, not 403) | `backend/src/middleware/ownsStudent.ts`, `services/studentService.ts`, `services/masteryService.ts` | `roleChecks.test.ts`, `mastery.test.ts` |
| | bcrypt passwords; deactivated accounts locked out at once; zod on every body | `backend/src/services/authService.ts`, `middleware/authenticate.ts`, `models/*Schemas.ts` | `admin.test.ts`, `roleChecks.test.ts` |
| | Uploads checked by their bytes; server-chosen file names (no stored XSS) | `backend/src/services/mediaStore.ts`, `middleware/upload.ts` | `content.test.ts` |
| | A child token only grants the child's own data; route guards per role | `backend/src/routes/meRoutes.ts`, `frontend/src/app/RequireRole.tsx` | `roleChecks.test.ts` |
| | Secrets only in Render's settings; production refuses the dev JWT secret; Cloudinary requests signed on the server; HTTPS | `backend/src/config.ts`, `backend/src/services/storage/cloudinaryStorage.ts`, `render.yaml` | `deployment.test.ts` |
| **Modifiability & extensibility** | Activity plug-in interface: a new activity is a new folder; Numbers is the second one | `frontend/src/features/learning/activityTypes.ts`, `activityRegistry.ts`, `activities/pictureMatching/`, `activities/numbers/` | [docs/ADDING_AN_ACTIVITY.md](docs/ADDING_AN_ACTIVITY.md), `pictureMatching.test.ts`; Numbers levels 3 to 5 added without changing the engine (commit b81658d) |
| | Cards, units, Talk categories, voice packs and accounts are data | `backend/prisma/seed-data/*.json`, `backend/media/audio/<pack>/`, `backend/prisma/schema.prisma` | No card in code |
| | Teachers add, edit and delete cards, and add units, Talk categories and recordings at runtime | `backend/src/services/contentService.ts`, `frontend/src/features/content/` | `content.test.ts` |
| | Seams for change: one record writer, one API client, one schema for SQLite and PostgreSQL, one storage interface (disk, Cloudinary or database) | `frontend/src/services/recordWriter.ts`, `apiClient.ts`, `backend/scripts/postgres-schema.ts`, `backend/src/services/storage/` | Offline storage added without touching the Learning Engine; the API tests can run on both databases (`npm run test:postgres -w backend`) |

## Getting started

**Requirements:** Node.js 20 or newer (tested with Node 24) and npm 10+. Windows is only needed to regenerate the
placeholder audio (the generated files are committed).

```bash
npm install
npm run setup          # creates backend/.env, builds the SQLite database, loads the seed data
npm run dev            # development: API on http://localhost:4000, app on http://localhost:5173
```

| Command | Use it for |
|---|---|
| `npm run dev` | development (hot reload, no service worker) |
| `npm run preview` | the demo: builds the PWA, app on http://localhost:4173 with offline mode |
| `npm run preview:https` | a real tablet on the same Wi-Fi: `https://<laptop-LAN-IP>:4443`, see [docs/TABLET_SETUP.md](docs/TABLET_SETUP.md) |
| `npm run db:reset` | wipe and re-seed the database, e.g. to repeat the demo |
| `npm test` | all 483 tests (backend + frontend) |
| `npm run typecheck` | TypeScript in both workspaces |

Only one EchoLink API can use port 4000: stop `npm run dev` before `npm run preview`. More commands and team notes:
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

Test accounts and the demo steps: [Try it live](#try-it-live) (locally the passwords are `teacher123` and `admin123`).
Nothing else is needed locally: no database server, no cloud account. PostgreSQL and Cloudinary are only used by the
deployed version.

## Deployment

**Live demo:** [echolink-t9c0.onrender.com](https://echolink-t9c0.onrender.com) (test accounts and a 5-minute demo: [Try it live](#try-it-live))

> [!NOTE]
> The live demo runs on Render's free plan, which **sleeps after 15 minutes without visitors**. The first visit after
> that can take **up to a minute** while it wakes up; after that it is fast. Open it a minute before a demo.

One Render web service serves the API, the seeded media and the built PWA from a single HTTPS address, so offline
mode and the microphone work on a tablet without any certificate setup.

| Part | Service | Set by |
|---|---|---|
| Web service (Express + built PWA), Singapore | Render, free plan | [`render.yaml`](render.yaml) (Blueprint) |
| Database | Neon PostgreSQL 17, Singapore | `DATABASE_URL`, `DIRECT_URL` |
| Uploaded pictures and recordings | Cloudinary; Neon if Cloudinary refuses a file | `STORAGE=cloudinary`, `CLOUDINARY_*` |

Every push to `main` builds (`npm run build:prod`), applies new database migrations and restarts. The first start
on an empty database loads the demo data. Secrets are set in the Render dashboard only, never committed: the full list
is in [`backend/.env.example`](backend/.env.example).

Setting it up step by step, resetting the demo data, and running the tests on PostgreSQL:
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Project structure

```
echolink/
├── backend/
│   ├── prisma/          schema + migrations (SQLite), postgres/ (generated, production),
│   │                    seed.ts, seed-data/*.json (content is data)
│   ├── media/           pictures, avatars, voice packs (audio/<pack>/), uploads/ (dev)
│   ├── scripts/         PostgreSQL schema generator, PostgreSQL test run, asset scripts
│   ├── src/
│   │   ├── routes/      URL → middleware chain → controller (index.ts = access-control map)
│   │   ├── middleware/  authenticate, requireRole, ownsStudent, upload, errorHandler
│   │   ├── controllers/ validate input (zod), call a service
│   │   ├── services/    business rules: mastery, progress, content, admin, bundle, media,
│   │   │                storage/ (local disk, Cloudinary or database)
│   │   └── sync/        POST /api/sync: records from the tablet
│   └── tests/           API and rule tests (own throwaway database)
├── frontend/
│   └── src/
│       ├── app/         router, route guards, auth and profile providers, child home
│       ├── features/    one folder per module: auth, learning, aac, mastery, rewards,
│       │                progress, profile, content, admin
│       ├── services/    API client, audio, offline store, sync manager, PWA
│       └── components/  shared UI and the theme (both design modes)
├── docs/                architecture, deployment, guides, assets/ (logo, banner), screenshots/
└── render.yaml          Render Blueprint (production)
```

The full layout with every module is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#layers-development-view).

## Known issues / TODO

- [ ] **Bahasa Melayu voice.** The recordings are made with a computer voice, like the English ones. Real recordings would
  sound better: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#bahasa-melayu-recordings).
- [ ] **Each child needs a connection the first time on a tablet.** After that they can log in, learn and talk there
  without one. Teacher and admin pages always need a connection.
- [ ] **Offline mode on a tablet over the laptop's Wi-Fi needs a trusted certificate** (mkcert, see
  [docs/TABLET_SETUP.md](docs/TABLET_SETUP.md)). The live demo is HTTPS and needs nothing; on the laptop,
  `npm run preview` has full offline mode with no setup.
- [ ] **The live site is a demo.** Anyone with the link can open a child's account by tapping their picture, so it must
  only ever hold demo data, never real children's data. Before real use: change every password, set
  `DEMO_MODE=false` and remove the demo accounts.
- [ ] **The free hosting sleeps** (first visit after 15 idle minutes takes up to a minute) and a database reset does
  not delete uploads in Cloudinary (delete them in its Media Library, see
  [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#resetting-the-production-data)).
- [ ] **Class figures are approximate for busy classes.** The dashboard counts at most each child's latest 20 sessions
  and 50 sentences.
- [ ] **No licence file yet.** Choose a licence for the code before publishing the repository.

## Credits and licences

- **Pictures:** the built-in cards, profile animals and home tiles use EchoLink's own picture set
  (`backend/media/pictures/`).
- **Pictograms:** the earlier card pictures, still in the repository and in the "before" pictures in `docs/evidence/`, are **ARASAAC**
  pictograms (`backend/arasaac/`, not used by the app). *The pictographic symbols used are the property of the
  Government of Aragón and have been created by Sergio Palao for ARASAAC (https://arasaac.org), which distributes them
  under a Creative Commons licence [BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).* Used
  unmodified and non-commercially; the source is stored with every card. Details:
  [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#symbols-and-licences).
- **Fonts:** [Nunito](https://fonts.google.com/specimen/Nunito) and [Geist](https://fonts.google.com/specimen/Geist),
  both under the SIL Open Font License 1.1, self-hosted through Fontsource. The banner text is drawn from Nunito.
- **Original artwork:** the meadow background, the app icon and the banner (with Echo the bird, no longer used in the
  app) were drawn for EchoLink.
- **Audio:** the English and Bahasa Melayu recordings were generated with Windows text-to-speech.
- **Badges:** [shields.io](https://shields.io) with icons from [Simple Icons](https://simpleicons.org).
- **Libraries:** React, Vite, Tailwind CSS, Express, Prisma and the other open-source packages in `package.json`,
  each under its own licence.

## Team

| No. | Name | Matric no. |
|---|---|---|
| 1 | Wong Min Jian | 25100350 |
| 2 | Goh Ming Chei | 24304529 |
| 3 | Wang Juan | 24300544 |
| 4 | Lee Yik Kai | 24304348 |
| 5 | Chee Yu Jun | 24303590 |

## Course

**CKS221/CSE341 Software Architecture and Design**, Universiti Sains Malaysia, Semester 1 2026/2027.

The project proposal (`EchoLink_Final_Proposal.md`, kept outside this repository) is the source of truth for the
modules, quality attributes and demo scenario.
