# User guide

A walk through every part of EchoLink with the seeded demo data. The short version of the demo is in the
[README](../README.md#demo-in-5-minutes); this guide adds what to look for at each step.

Start with fresh data (`npm run db:reset`), then `npm run dev` (http://localhost:5173) or, for offline mode,
`npm run preview` (http://localhost:4173). Use two windows: the child's tablet and a teacher window (a private window
keeps both logged in).

## Contents

- [Accounts](#accounts)
- [Child: Learn (Section 5, steps 2–3)](#child-learn-section-5-steps-23)
- [Teacher: Mastery Bridge (step 4)](#teacher-mastery-bridge-step-4)
- [Child: Talk (step 5)](#child-talk-step-5)
- [Teacher: student pages (step 1)](#teacher-student-pages-step-1)
- [Teacher: dashboard, students, reports](#teacher-dashboard-students-reports)
- [Content library](#content-library)
- [Admin: user management](#admin-user-management)
- [Offline mode (step 6)](#offline-mode-step-6)

## Accounts

| Role | Login |
|---|---|
| Child | tap **Adam** or **Siti** on the picture login screen |
| Teacher | `teacher@echolink.test` / `teacher123` (Cikgu Aina, teaches Adam and Siti) |
| Admin | `admin@echolink.test` / `admin123` |

- **Adam** is the child from Proposal Section 5: low volume, Learn level 2 (3 pictures), 2×2 board, names on, the Fruit unit,
  and two earlier 5-question Fruit sessions in which he got "apple" right on the first try. His next Fruit session is
  scripted (`DEMO_MODE=true`), so the demo is repeatable.
- **Siti** speaks Bahasa Melayu, has a 2×3 board, Learn level 1 (2 pictures) and animations off.

These passwords are for local development only. The live site has its own, which are never written in this repository
(see [DEPLOYMENT.md](DEPLOYMENT.md#live-passwords)).

## Child: Learn (Section 5, steps 2–3)

1. On the tablet, tap **Adam**. The home screen greets him with his picture and star total (12). Tap the
   greeting to hear it, or the stars to hear how many. Adam has one
   unit, Fruit, so **Learn** opens it.
2. Tap **Learn**. The scripted session:
   - Task 1: *"Find the banana"* with orange, banana, grape. The word is only heard, not shown. Tap
     **orange** first: it sways gently, *"Let's try again"* plays, then the prompt repeats. Tap **banana**: a soft
     chime, the other cards fade, and the card moves to the centre and turns over to show and say its word. A star
     floats to the row at the top (with animations off nothing moves; the word just appears). Tap **Next**.
   - Task 2 grape, task 3 **apple**, task 4 orange, task 5 papaya: tap the right card, then **Next** (**All done** after the last one).
   - *All done, Adam!* in the meadow, with 6 stars this session (5 answers + 1 for finishing). "All done" is said once.
3. A second wrong tap on the same question fades the other cards and makes the correct one glow, so every question
   ends in success.
4. The yellow **speaker** button plays the prompt again at any time.

To leave a lesson early, **press and hold** the **Hold for home** button (top left, a round white button with a house)
until the ring around the icon fills (0.7 s). A tap does nothing on
purpose, so a child can't leave by accident; it only shows a "Hold to go home" hint. **Hold to log out** (bottom right
of the home screen) works the same way. Home shows only its icon; the hint names it.

The scripted plan is used once. To repeat the demo, run `npm run db:reset` (or `npm run db:seed -w backend`).

## Child: Numbers

Tap **Numbers** on the home screen. Five questions, with the same stars, speaker and **Next** button as Learn.

- **Level 1**, know the numbers 1 to 5: *"Find three"*, then tap the number.
- **Level 2**, count to 5: *"How many apples are there?"*. Tapping a picture counts it aloud (1, 2, 3...). This is only a help: it is not an
  answer and is not saved.
- **Level 3**, the numbers 6 to 10: two questions like level 1, then three like level 2.
- **Level 4**, adding with pictures, up to 5: two groups with **+** between them, *"How many apples are there altogether?"*.
- **Level 5**, taking away with pictures: some fade and get a line through them, *"How many apples are left?"*.
- At levels 4 and 5 the sum is shown and said after the right answer: *2 + 1 = 3*, *"Two and one makes three"*.
- After one wrong tap, dots appear under the numbers. After two, the right number glows.

Each child has one level for Learn and one for Numbers. The teacher sets them under **Students** → the child →
*Progress*, with **+** and **−** next to each level.

### Moving up a level

The app suggests the next level when the child was right on the first tap at least 80% of the time (12 of 15) over the
last 3 finished sessions at the current level. It never changes a level by itself:

1. The dashboard's **Waiting for your approval** list shows, for example, *Siti is ready for Numbers Level 2* with
   *"13 of 15 first try, last 3 sessions"*. The child's *Progress* page says so too.
2. **Move up**: the child starts the new level from the next session.
3. **Not yet**: the child stays. The level is suggested again after 3 new sessions, if the child is still ready.

If newer sessions go less well before the teacher decides, the suggestion disappears. Setting a level with **+** or **−**
also closes it. The highest level is 2 in Learn and 5 in Numbers, so nothing is suggested above that.

### Learn levels

- **Level 1**: two very different pictures, one from the child's unit and one from another unit (a banana and a glass of
  milk). 2 of every 5 questions ask for the other-unit picture, so always tapping the fruit does not work. Level 1
  answers are saved and shown in reports, but they never suggest a word for the board. The teacher can still add any
  card to the board directly.
- **Level 2**: three similar pictures from the same unit.

If the teacher sets *Pictures to choose from* to 2, 3 or 4, that number is used at every level.

## Teacher: Mastery Bridge (step 4)

1. Log in as the teacher. The dashboard's **Waiting for your approval** list shows *Adam knows "apple"* with *"3 of 3 first try,
   last 3 sessions"*. Banana is not suggested (it needed a hint), and neither is grape, which has only 2 sessions so far.
2. Click **Add to board**: apple goes onto Adam's Food & Drinks board, after the cards already there.
3. **Not yet** keeps the card off the board; it is suggested again only after the child practises it in a new
   session that still meets the rule.

The list refreshes every 15 seconds and when the window gets focus, so a new suggestion can take a moment.

## Child: Talk (step 5)

1. On the tablet: Home (hold), then **Talk**. The board shows:
   - the sentence strip, with Clear and a large **Speak** button
   - the yellow **core words** row: *I want, Help, Toilet, More, Stop*, always in the same place
   - the *Food & Drinks* folder on a 2×2 grid: water, milk and now **apple**, added after them so no card moves
2. Tap **I want**, then **apple**. Each card speaks its word and joins the strip as a chip; each chip has a small
   remove button. Tap **Speak** (or a chip) and the tablet says *"I want apple"*. The sentence is saved as an AAC record
   and appears on the teacher's Progress tab.
3. The board reloads the child's bundle every time it opens, so an approved card shows up straight away.
4. Siti's board shows the same layout in Bahasa Melayu: *Saya mahu, Tolong, …* and *Makanan & Minuman*, on a 2×3 grid.
   Until the BM recordings exist, its audio uses the Web Speech fallback: see
   [Known issues](../README.md#known-issues--todo).

## Teacher: student pages (step 1)

Click **Students**, then **Adam**. His page has a profile header and three tabs:

- **Progress**: the child's Learn and Numbers levels; first-try accuracy with one bar per session (green once it reaches
  the child's mastery level, the dashed line); sessions, hints, usual time to answer, sentences in Talk and stars;
  accuracy per word (hints and times under *Show as table*) and per unit; the sentences and cards used most in Talk
  (*Show every sentence* for the full list); recent sessions. Choose the last 7 days, 30 days or all time. "–" means no
  data yet, not 0%.
- **Settings**, in three groups. *Sound and movement*: volume and maximum volume, animations, background pictures.
  *Learn and Numbers*: pictures to choose from (*Automatic* follows the Learn level), when Learn shows the word, mastery.
  *Talk*: language, cards on each page, names under pictures. Beside them is a preview of what the child sees in Talk.
  Choose **Save settings**. *Learning units*, below, has its own **Save units**. Adam's seed values are already the
  Section 5 ones, so for the demo change one (e.g. 2×2 → 3×3), save, and show it on the tablet. The tablet picks changes
  up when it next shows the home screen or opens the board.
- **Board**: the cards on the child's board, category by category, each with **Remove**, and **Add a card now** (for example
  a photo of the child's own things). New cards always go at the end. Adding a card that is waiting for approval
  approves it at the same time.

## Teacher: dashboard, students, reports

- **Dashboard**: the words and levels waiting for your approval; this week's first-try accuracy with its trend over 4 weeks; sessions
  per day and sentences in Talk this week; the most used words; recent activity. The charts have a "Show as table" view.
  Everything refreshes every 15 seconds.
- **Students**: search by name or unit, and sort by any column (name, units, Learn and Numbers level, accuracy, last
  active, stars, waiting).
- **Reports**: one row per student for 7 days, 30 days or all time, with the words that need practice. **Print or save
  PDF** uses the browser.
- The green label at the top right shows when the screen last got data. It never claims that tablets are synced: each tablet shows its own
  upload status on its home screen.

## Content library

The cards are shown together, or one group at a time (core row, a unit, Talk only).

1. **New card** (top right): add the photo: tap the dashed picture box (or use **Choose from device**), **Take photo** with the
   tablet's camera, or drag a photo onto the box on a computer. JPG, PNG or WebP up to 20 MB; big photos are scaled to
   800 px. The preview has **Replace** and **Remove**; a wrong file type or a too-big file is explained right under the
   box. Type the name (English, and Bahasa Melayu if you have it), pick the category in Talk and, optionally, a unit in Learn.
   Record the word and the question (*"Find the water bottle"*) with the round microphone button (a red dot and a timer show while
   recording, 8 s maximum; press it again to stop), **Play** to listen back, and **Save card**. A card with a unit is
   practised by every child who has that unit; a "Talk only" card is added from the student's Board tab.
2. **New unit** (top right): e.g. *Classroom / Bilik darjah*, then assign it on a student's Settings tab.
3. **Talk categories** (top right): add a tab for Talk, e.g. *Numbers / Nombor* (8 at most). The child sees it once they have
   a card in it. Only an empty category can be deleted: move or delete its cards first.
4. **Edit or delete a card:** choose the card, then **Edit card** (names, picture, category, unit) or **Delete card**. Only the
   teacher who made it, or an admin, can do this; the five core words always stay. An edited card keeps its place on
   every board. If its name changes, record it again. A deleted card leaves Learn and every Talk board, but past reports keep it.
5. **A card's recordings:** choose the card to see and play them (▶). A card without a recording is read by the tablet's
   text-to-speech voice. The teacher who made a card, or an admin, can record or replace its voice there, e.g. an
   admin records the Bahasa Melayu core row.

Recording needs the microphone on a secure page: `http://localhost` works; a tablet on the laptop's LAN address needs
the HTTPS preview ([TABLET_SETUP.md](TABLET_SETUP.md)). Without it, the recorder offers **choose a file** instead.

## Admin: user management

Log in as the admin and open **Admin**.

- **Teachers:** add a teacher (name, email, first password of at least 8 characters), reset a password, deactivate or
  reactivate. A deactivated teacher is logged out at once.
- **Students:** enrol a student. The picture is optional: choose an animal or add a photo (with neither, the child gets an
  illustrated animal). Assign or move a student to a teacher, and deactivate or reactivate them. A deactivated student
  disappears from the picture login screen and their tablet is logged out; their records are kept.
- A new teacher sees only the students assigned to them; opening another teacher's student shows "not found".

## Offline mode (step 6)

```bash
npm run preview    # builds the app, then API on :4000 + built app (with service worker) on http://localhost:4173
```

1. Open http://localhost:4173 and tap **Adam** while online. The service worker installs and downloads all of Adam's
   pictures and recordings in the background (a few seconds).
2. Go offline: Chrome DevTools → *Network* → **Offline**, or Airplane Mode on a tablet.
3. Reload: the app still opens, with Adam's board and units. After **Hold to log out**, the login page shows the children
   who have used this device, and they can log in.
4. Talk → **I want** + **water** → **Speak**. The recording plays at once. Every child
   screen shows **"Offline mode"** at the top, and the home screen adds *"Everything is saved on this tablet. It will be
   sent when the internet is back."* The small line at the bottom left counts what is waiting. Reloading or closing the tab loses
   nothing. A whole Learn session also works offline.
5. Go back online. Within a moment the screen says **"Back online"**, the small line says **"All saved"**, and the teacher's Progress tab shows the sentence
   within 15 seconds, without reloading. An offline Learn session triggers the Mastery Bridge as soon as it is
   uploaded.

To see the queue itself: DevTools → *Application* → *IndexedDB* → `echolink` → `records` (`state`: queued / synced /
parked). How it works: [OFFLINE_AND_SYNC.md](OFFLINE_AND_SYNC.md).

Measured in Chrome against the built app: the app reloaded offline; a sentence and a whole 5-question session were
kept on the tablet and uploaded on reconnect; the dashboard showed the sentence after 15 s, and the apple suggestion
reached the approval queue 14 s after reconnecting.
