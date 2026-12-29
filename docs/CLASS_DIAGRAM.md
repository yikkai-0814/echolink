# Class diagrams

How EchoLink is built, as UML class diagrams drawn from the code. One diagram with every class would be unreadable, so
there are three views:

1. [Domain model](#1-domain-model): what is stored (Prisma schema, `backend/prisma/schema.prisma`).
2. [Backend](#2-backend): the Express API in layers, from a request to the database and the file storage.
3. [Frontend](#3-frontend): the child's learning and talking engines, the activity plug-in, audio and offline sync.

The diagrams below are Mermaid (GitHub draws them). Image copies for a report are in [diagrams/](diagrams/):
[domain model](diagrams/class-domain-model.png), [backend](diagrams/class-backend.png),
[frontend](diagrams/class-frontend.png) (PNG, and SVG for sharp printing).

**Reading the diagrams.** EchoLink is written in TypeScript, where many building blocks are modules of functions
rather than classes. They are drawn as classes with a stereotype:

| Stereotype | Meaning |
|---|---|
| `«entity»` | a database table (Prisma model) |
| `«enumeration»` | a fixed set of values, stored as a string |
| `«interface»` | a TypeScript interface; dashed arrow with a hollow head = implements it |
| `«service»` | a backend module of business-rule functions (one file in `services/`) |
| `«pure»` | business rules with no database or I/O, unit-tested on their own |
| `«controller»`, `«middleware»`, `«router»` | the Express request path |
| `«component»`, `«context»`, `«hook»` | React parts of the frontend |
| `«singleton»` | a class with exactly one shared instance |

Arrows: solid line with numbers = association with multiplicity; diamond = composition (the part is deleted with the
whole); hollow triangle = inheritance; dashed arrow = depends on / uses.

## 1. Domain model

One `User` table holds all three roles. A child's account owns one `StudentProfile` (the sensory profile and
settings); a teacher is linked to the profiles of the children they teach. Learning records (`LearningSession`,
`Attempt`) and talking records (`AacEvent`) belong to the profile. The Mastery Bridge turns enough first-try-correct
attempts into a `MasterySuggestion`; approving it creates an `UnlockedCard`, which puts the card on the child's board.
Learn and Numbers each have their own level on the profile; a `LevelSuggestion` proposes the next one, and approving it
changes the level.

```mermaid
classDiagram
  direction LR

  class Role {
    <<enumeration>>
    ADMIN
    TEACHER
    CHILD
  }

  class User {
    <<entity>>
    +String id
    +Role role
    +String name
    +String? email
    +String? passwordHash
    +String? avatarUrl
    +String? avatarAnimal
    +Boolean active
    +DateTime createdAt
  }

  class StudentProfile {
    <<entity>>
    +String userId
    +String? teacherId
    +Float volume
    +Float maxVolume
    +Boolean animationsOn
    +Int matchingChoices
    +Int learnLevel
    +Int numbersLevel
    +String showWord
    +String boardGrid
    +Boolean labelsOn
    +Boolean backgroundPictures
    +String language
    +Float masteryThreshold
  }

  class Unit {
    <<entity>>
    +String id
    +String key
    +String nameEn
    +String nameMs
    +Int sortOrder
  }

  class BoardFolder {
    <<entity>>
    +String id
    +String key
    +String nameEn
    +String nameMs
    +Int sortOrder
  }

  class Card {
    <<entity>>
    +String id
    +String key
    +String labelEn
    +String? labelMs
    +String imageUrl
    +String? imageCredit
    +Boolean isCore
    +Int? coreOrder
    +DateTime createdAt
  }

  class VoicePack {
    <<entity>>
    +String id
    +String key
    +String language
    +String name
    +String promptTemplate
    +String phraseTexts
  }

  class AudioClip {
    <<entity>>
    +String id
    +String kind
    +String? phraseKey
    +String url
  }

  class UnitAssignment {
    <<entity>>
    +DateTime assignedAt
  }

  class UnlockedCard {
    <<entity>>
    +String source
    +DateTime unlockedAt
  }

  class ScriptedPlan {
    <<entity>>
    +String id
    +String questions
    +DateTime? consumedAt
  }

  class LearningSession {
    <<entity>>
    +String id
    +String area
    +Int? level
    +String activityId
    +String? scriptedPlanId
    +DateTime startedAt
    +DateTime? endedAt
    +Int questionCount
    +Int firstTryCorrect
    +Int starsEarned
  }

  class Attempt {
    <<entity>>
    +String id
    +String targetCardId
    +String firstSelectedCardId
    +Boolean firstTryCorrect
    +Int wrongTaps
    +Int hintLevel
    +Int responseMs
    +DateTime createdAt
  }

  class MasterySuggestion {
    <<entity>>
    +String id
    +String status
    +String evidence
    +DateTime createdAt
    +DateTime? decidedAt
  }

  class LevelSuggestion {
    <<entity>>
    +String id
    +String area
    +Int fromLevel
    +Int toLevel
    +String status
    +String evidence
    +DateTime createdAt
    +DateTime? decidedAt
  }

  class AacEvent {
    <<entity>>
    +String id
    +String cardIds
    +String sentenceText
    +String language
    +DateTime createdAt
  }

  User ..> Role : role
  User "1" *-- "0..1" StudentProfile : owns (child)
  User "0..1" -- "0..*" StudentProfile : teaches
  User "0..1" -- "0..*" Card : created
  User "0..1" -- "0..*" MasterySuggestion : decided
  User "0..1" -- "0..*" LevelSuggestion : decided

  StudentProfile "1" *-- "0..*" UnitAssignment
  Unit "1" *-- "0..*" UnitAssignment
  StudentProfile "1" *-- "0..*" UnlockedCard
  Card "1" *-- "0..*" UnlockedCard
  StudentProfile "1" *-- "0..*" ScriptedPlan
  Unit "1" *-- "0..*" ScriptedPlan
  StudentProfile "1" *-- "0..*" LearningSession
  Unit "0..1" -- "0..*" LearningSession
  LearningSession "1" *-- "0..*" Attempt
  StudentProfile "1" *-- "0..*" MasterySuggestion
  Card "1" *-- "0..*" MasterySuggestion
  StudentProfile "1" *-- "0..*" LevelSuggestion
  StudentProfile "1" *-- "0..*" AacEvent

  Unit "0..1" -- "0..*" Card : practised in
  BoardFolder "0..1" -- "0..*" Card : shown in
  VoicePack "1" *-- "0..*" AudioClip
  Card "0..1" *-- "0..*" AudioClip : word / prompt
```

Notes:

- `UnitAssignment` and `UnlockedCard` are association classes (many-to-many with extra data); their keys are the
  pair of ids.
- `LearningSession`, `Attempt` and `AacEvent` ids are created on the tablet, so a record that is uploaded twice is
  stored once (offline sync).
- A core-row card (*I want, Help, Toilet, More, Stop*) has `isCore = true`, a `coreOrder` and no unit.
- `area` is `learn` or `numbers`. A Numbers session has no unit. `LearningSession.level` is the level that was played
  (empty for sessions recorded before levels existed).
- `Attempt.targetCardId` and `firstSelectedCardId` are plain card ids, not foreign keys. In Numbers they hold the number,
  e.g. `number:3`.
- A suggestion's `status` is `PENDING`, `APPROVED` or `REJECTED`. A `LevelSuggestion` can also be `SUPERSEDED`: the teacher
  set the level directly while it was waiting.

## 2. Backend

A request goes through the router, the access-control middleware, a controller (which validates the input with zod)
and a service (the business rules), which uses Prisma for the database. Uploaded files go through the
`MediaStorage` interface, so development (local disk) and production (Cloudinary) are interchangeable.

```mermaid
classDiagram
  direction LR

  class ApiRouter {
    <<router>>
    /api/health
    /api/auth
    /api/me
    /api/sync
    /api/students
    /api/mastery
    /api/levels
    /api/content
    /api/admin
  }

  class Authenticate {
    <<middleware>>
    +authenticate(req, res, next)
  }
  class RequireRole {
    <<middleware>>
    +requireRole(...roles) RequestHandler
  }
  class OwnsStudent {
    <<middleware>>
    +ownsStudent(req, res, next)
  }
  class ErrorHandler {
    <<middleware>>
    +errorHandler(err, req, res, next)
  }
  class HttpError {
    +Number status
    +String message
  }
  class Error

  class AuthController { <<controller>> }
  class MeController { <<controller>> }
  class StudentController { <<controller>> }
  class MasteryController { <<controller>> }
  class LevelController { <<controller>> }
  class ContentController { <<controller>> }
  class AdminController { <<controller>> }

  class AuthService {
    <<service>>
    +loginStaff(email, password)
    +loginChild(studentId)
    +listAvatars()
    +signToken(user) String
    +verifyToken(token) TokenClaims
  }
  class BundleService {
    <<service>>
    +getChildBundle(studentId) ChildBundle
  }
  class SyncService {
    <<service>>
    +ingestRecords(studentId, records) SyncResult
  }
  class StudentService {
    <<service>>
    +listStudents(caller)
    +getStudent(studentId)
    +updateSettings(studentId, patch)
    +setLevel(caller, studentId, area, level)
    +setUnits(studentId, unitIds)
    +addBoardCard(caller, studentId, cardId)
    +removeBoardCard(studentId, cardId)
  }
  class ProgressService {
    <<service>>
    +getProgress(studentId, days) ProgressReport
  }
  class MasteryService {
    <<service>>
    +evaluateMastery(studentId, cardIds) String[]
    +listPendingSuggestions(caller)
    +approveSuggestion(caller, id)
    +rejectSuggestion(caller, id)
  }
  class LevelService {
    <<service>>
    +evaluateLevel(studentId, area)
    +listPendingLevels(caller)
    +approveLevel(caller, id)
    +rejectLevel(caller, id)
  }
  class ContentService {
    <<service>>
    +getLibrary(caller)
    +createUnit(input)
    +createFolder(input)
    +deleteFolder(folderId)
    +updateCard(caller, cardId, input, image)
    +deleteCard(caller, cardId)
    +createCard(caller, input, files)
    +setCardAudio(caller, cardId, kind, language, file)
  }
  class AdminService {
    <<service>>
    +listTeachers()
    +createTeacher(input)
    +updateTeacher(id, patch)
    +createStudent(input, photo)
    +updateStudent(id, patch)
  }

  class MasteryRule {
    <<pure>>
    +MASTERY_SESSION_WINDOW = 3
    +evaluateCard(answers, threshold) MasteryResult
  }
  class LevelRule {
    <<pure>>
    +LEVEL_SESSION_WINDOW = 3
    +LEVEL_UP_AT = 0.8
    +readyToMoveUp(sessions, area, level) LevelEvidence
  }
  class LevelRules {
    <<pure>>
    +MAX_LEVEL = learn 2, numbers 5
    +MASTERY_FROM_LEVEL = 2
    +isNumberAnswer(id) Boolean
  }
  class StarRules {
    <<pure>>
    +computeSessionStars(answered, completed) Number
  }
  class ProgressReportRules {
    <<pure>>
    +buildProgressReport(input) ProgressReport
    +median(values) Number
  }
  class AvatarAnimals {
    <<pure>>
    +ANIMALS
    +pickAnimal(taken) Animal
  }

  class MediaStore {
    <<service>>
    +sniffMedia(bytes, kind) String
    +saveUpload(file, kind) String
    +removeUpload(url)
  }
  class MediaStorage {
    <<interface>>
    +save(bytes, name, ext, kind) Promise~String~
    +owns(url) Boolean
    +remove(url) Promise~void~
  }
  class LocalStorage {
    -String dir
    +save(bytes, name, ext, kind) Promise~String~
    +owns(url) Boolean
    +remove(url) Promise~void~
  }
  class CloudinaryStorage {
    -CloudinaryOptions opts
    +save(bytes, name, ext, kind) Promise~String~
    +owns(url) Boolean
    +remove(url) Promise~void~
    +parseUrl(url)$
  }

  class PrismaClient {
    <<data access>>
    SQLite (development, tests)
    PostgreSQL (production)
  }

  note for PrismaClient "Every service uses it,<br>except MediaStore"

  ProgressService ..> ProgressReportRules
  MasteryService ..> MasteryRule
  AuthController ..> AuthService
  CloudinaryStorage ..|> MediaStorage
  ApiRouter ..> StudentController
  ContentService ..> MediaStore
  HttpError --|> Error
  SyncService ..> MasteryService : finished Learn session
  SyncService ..> StarRules
  ApiRouter ..> MeController
  ApiRouter ..> OwnsStudent
  ApiRouter ..> AdminController
  ApiRouter ..> AuthController

  ApiRouter ..> ContentController
  ApiRouter ..> MasteryController
  ErrorHandler ..> HttpError
  LocalStorage ..|> MediaStorage
  LevelService ..> LevelRule
  MasteryService ..> LevelRules
  AdminService ..> AvatarAnimals
  LevelRule ..> LevelRules

  ApiRouter ..> SyncService : POST /sync
  MasteryController ..> MasteryService
  AdminService ..> MediaStore
  ContentController ..> ContentService
  ApiRouter ..> LevelController
  AdminController ..> AdminService
  StudentController ..> ProgressService
  StudentController ..> StudentService
  ApiRouter ..> Authenticate
  MeController ..> BundleService
  ApiRouter ..> RequireRole
  MediaStore ..> MediaStorage
  SyncService ..> LevelService : finished session
  LevelController ..> LevelService

```

Notes:

- **Access control** is the chain `authenticate → requireRole → ownsStudent` on every route (the full map is in
  `backend/src/routes/index.ts` and [ARCHITECTURE.md](ARCHITECTURE.md#api-and-access-control)). Services throw
  `HttpError` for expected failures; `errorHandler` turns it into a JSON response.
- **The mastery rule is pure**: `MasteryRule.evaluateCard` looks at a card's answers in the child's last 3 sessions
  and the child's threshold. `MasteryService` loads the answers (not those from Learn level 1) and stores a
  `MasterySuggestion`; `SyncService` calls it when a finished Learn session is uploaded.
- **The level rule is pure too**: `LevelRule.readyToMoveUp` needs the last 3 finished sessions to be at the child's current
  level with at least 80% of the answers right on the first tap. `LevelService` stores a `LevelSuggestion`, and only a
  teacher or admin changes the level: by approving it, or directly with `StudentService.setLevel`. Levels that are not
  built yet are never suggested (`LevelRules.MAX_LEVEL`).
- **Storage strategy**: `getStorage()` returns `LocalStorage`, or `CloudinaryStorage` with `DatabaseStorage` as its fallback, depending on `STORAGE`; nothing
  else knows which one is used.

## 3. Frontend

The Learning Engine runs any activity that implements `ActivityPlugin` (today: picture matching and Numbers), so
a new activity is a new folder that registers itself. Every record (session, answer, sentence) goes through one writer into
IndexedDB, and the sync manager uploads it when there is a connection.

```mermaid
classDiagram
  direction LR

  class ActivityPlugin~Q~ {
    <<interface>>
    +String id
    +name: en, ms
    +area: learn or numbers
    +buildQuestions(ctx) Q[]
    +assetsFor(question, lang) images, audio
    +promptFor(question, lang) Clip
    +answerFor(question, lang) Clip
    +Component
    +score(results) Number
  }
  class QuestionProps~Q~ {
    <<interface>>
    +Q question
    +ChildSettings settings
    +playPrompt() Promise
    +playPhrase(key) Promise
    +msSincePrompt() Number
    +onAnswered(result)
    +onStar(from)
  }
  class PictureMatchingPlugin {
    +id = "picture-matching"
    +buildQuestions(ctx) MatchingQuestion[]
    +Component = PictureMatching
    +score(results) Number
  }
  class NumbersPlugin {
    +id = "numbers"
    +area = "numbers"
    +buildQuestions(ctx) NumberQuestion[]
    +Component = Numbers
    +score(results) Number
  }
  class PlanQuestions {
    <<pure>>
    +pictureCount(matchingChoices, level) Number
    +planMatchingQuestions(ctx) MatchingQuestion[]
  }
  class PlanNumbers {
    <<pure>>
    +CHOICES = 3
    +planNumbers(ctx) NumberQuestion[]
  }
  class ActivityRegistry {
    +getActivity(id) ActivityPlugin
    +listActivities() ActivityPlugin[]
  }
  class LearningEngine {
    <<component>>
    -questions
    -index
    -stars
    -answered
    +begin()
    +next()
  }
  class ErrorlessPrompt {
    <<hook>>
    +tap(cardId, from)
    +cardState(cardId) CardState
    +isCorrect(cardId) Boolean
  }
  class Errorless {
    <<pure>>
    +errorlessStep(state, cardId, targetId) next, outcome
  }
  class Celebrate {
    +STAR_FLIGHT_MS = 600
    +celebrate(from, to, onCount)
    +motionAllowed() Boolean
  }

  class CommunicationBoard {
    <<component>>
    -strip: StripItem[]
    -folderId
    -page
    +tapCard(card)
    +speakSentence()
  }
  class BoardArrangement {
    <<pure>>
    +boardArrangement(layout, width, height, grid) BoardArrangement
  }
  class BoardLayout {
    <<pure>>
    +parseGrid(boardGrid) Grid
    +boardFolders(folders, cards)
    +pageSlots(cards, grid, page)
  }
  class Sentence {
    <<pure>>
    +STRIP_SLOTS = 6
    +addToStrip(strip, card, slots)
    +removeItem(strip, key)
    +sentenceText(strip) String
  }

  class AudioService {
    <<singleton>>
    -AudioContext ctx
    -Map cache
    +unlock()
    +preload(urls)
    +say(clip, lang) Promise
    +saySequence(clips, lang) Promise
    +stopVoice()
    +chime()
    +setVolume(volume, maxVolume)
  }

  class AuthProvider {
    <<context>>
    +user: SessionUser
    +loginChild(studentId)
    +loginStaff(email, password)
    +logout()
  }
  class ProfileProvider {
    <<context>>
    +bundle: ChildBundle
    +refresh()
  }
  class ApiClient {
    +get(path)
    +post(path, body)
    +put(path, body)
    +patch(path, body)
    +delete(path)
  }
  class ApiError {
    +Number status
  }
  class Error

  class RecordWriter {
    +saveRecord(record)
    +flushRecords() Promise
  }
  class EchoLinkDb {
    +Table records
    +Table bundles
    +Table tokens
  }
  class Dexie
  class SyncManager {
    +startSyncManager()
    +syncNow() Promise
    +getSyncStatus() SyncStatus
    +rememberChildLogin(studentId, token)
  }
  class ChildBundleLoader {
    +fetchChildBundle() ChildBundle
  }
  note for SyncManager "Uploads with fetch POST /api/sync<br>using each child's saved token"

  RecordWriter ..> SyncManager : sync now
  PictureMatchingPlugin ..> PlanQuestions
  ApiError --|> Error
  NumbersPlugin ..> ErrorlessPrompt
  PictureMatchingPlugin ..|> ActivityPlugin
  NumbersPlugin ..|> ActivityPlugin
  CommunicationBoard ..> ProfileProvider : bundle
  ChildBundleLoader ..> ApiClient : GET /me/bundle
  ChildBundleLoader ..> EchoLinkDb : offline copy
  CommunicationBoard ..> AudioService
  PictureMatchingPlugin ..> ErrorlessPrompt
  RecordWriter ..> EchoLinkDb : queue
  SyncManager ..> EchoLinkDb : read and mark records

  CommunicationBoard ..> Sentence
  CommunicationBoard ..> RecordWriter : AAC sentence
  LearningEngine ..> Celebrate : star to the counter
  CommunicationBoard ..> BoardLayout
  ActivityRegistry o-- "1..*" ActivityPlugin : registers

  LearningEngine ..> ActivityRegistry : getActivity()
  ErrorlessPrompt ..> Errorless
  LearningEngine ..> AudioService
  ProfileProvider ..> ChildBundleLoader
  LearningEngine ..> RecordWriter : session, attempts
  AuthProvider ..> SyncManager : remember child login
  LearningEngine ..> QuestionProps : gives the activity
  CommunicationBoard ..> BoardArrangement : per screen size
  AuthProvider ..> ApiClient : login
  EchoLinkDb --|> Dexie
  NumbersPlugin ..> PlanNumbers
  LearningEngine ..> ProfileProvider : bundle
```

Notes:

- **Plug-in (Open/Closed principle):** the Learning Engine only knows `ActivityPlugin` and `QuestionProps`. Adding an
  activity means a new folder whose `index.ts` exports an `ActivityPlugin`; the registry finds it by itself
  ([ADDING_AN_ACTIVITY.md](ADDING_AN_ACTIVITY.md)). Numbers was added this way.
- **Levels:** the engine passes the child's level for that area to `buildQuestions(ctx)`, and saves the area and the level
  with the session. Numbers runs in the same engine, without a unit.
- **One writer, one queue:** screens never call the API to save a record. `RecordWriter` puts it in IndexedDB
  (`EchoLinkDb.records`) at once, and `SyncManager` uploads queued records in order, retrying until the server has
  them ([OFFLINE_AND_SYNC.md](OFFLINE_AND_SYNC.md)).
- **Pure rules** (`Errorless`, `PlanQuestions`, `PlanNumbers`, `BoardArrangement`, `BoardLayout`, `Sentence`) have no React or I/O and are unit-tested
  on their own.
- `AudioService` is a single shared instance, so only one voice speaks at a time across the app.
