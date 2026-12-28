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
    +String activityId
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

  StudentProfile "1" *-- "0..*" UnitAssignment
  Unit "1" *-- "0..*" UnitAssignment
  StudentProfile "1" *-- "0..*" UnlockedCard
  Card "1" *-- "0..*" UnlockedCard
  StudentProfile "1" *-- "0..*" ScriptedPlan
  Unit "1" *-- "0..*" ScriptedPlan
  StudentProfile "1" *-- "0..*" LearningSession
  Unit "1" -- "0..*" LearningSession
  LearningSession "1" *-- "1..*" Attempt
  StudentProfile "1" *-- "0..*" MasterySuggestion
  Card "1" *-- "0..*" MasterySuggestion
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
- `Attempt.targetCardId` and `firstSelectedCardId` are plain card ids, not foreign keys.

## 2. Backend

A request goes through the router, the access-control middleware, a controller (which validates the input with zod)
and a service (the business rules), which uses Prisma for the database. Uploaded files go through the
`MediaStorage` interface, so development (local disk) and production (Cloudinary) are interchangeable.

```mermaid
classDiagram
  direction TB

  class ApiRouter {
    <<router>>
    /api/health
    /api/auth
    /api/me
    /api/sync
    /api/students
    /api/mastery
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
  class ContentService {
    <<service>>
    +getLibrary(caller)
    +createUnit(input)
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
    +saveGeneratedSvg(svg) String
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

  ApiRouter ..> Authenticate
  ApiRouter ..> RequireRole
  ApiRouter ..> OwnsStudent
  ApiRouter ..> AuthController
  ApiRouter ..> MeController
  ApiRouter ..> StudentController
  ApiRouter ..> MasteryController
  ApiRouter ..> ContentController
  ApiRouter ..> AdminController
  ApiRouter ..> SyncService : POST /sync
  HttpError --|> Error
  ErrorHandler ..> HttpError

  AuthController ..> AuthService
  MeController ..> BundleService
  StudentController ..> StudentService
  StudentController ..> ProgressService
  MasteryController ..> MasteryService
  ContentController ..> ContentService
  AdminController ..> AdminService

  SyncService ..> MasteryService : after each upload
  SyncService ..> StarRules
  MasteryService ..> MasteryRule
  ProgressService ..> ProgressReportRules
  AdminService ..> AvatarAnimals
  AdminService ..> MediaStore
  ContentService ..> MediaStore
  MediaStore ..> MediaStorage
  LocalStorage ..|> MediaStorage
  CloudinaryStorage ..|> MediaStorage

  AuthService ..> PrismaClient
  BundleService ..> PrismaClient
  SyncService ..> PrismaClient
  StudentService ..> PrismaClient
  ProgressService ..> PrismaClient
  MasteryService ..> PrismaClient
  ContentService ..> PrismaClient
  AdminService ..> PrismaClient
```

Notes:

- **Access control** is the chain `authenticate → requireRole → ownsStudent` on every route (the full map is in
  `backend/src/routes/index.ts` and [ARCHITECTURE.md](ARCHITECTURE.md#api-and-access-control)). Services throw
  `HttpError` for expected failures; `errorHandler` turns it into a JSON response.
- **The mastery rule is pure**: `MasteryRule.evaluateCard` looks at a card's answers in the child's last 3 sessions
  and the child's threshold. `MasteryService` loads the answers and stores a `MasterySuggestion`; `SyncService` calls
  it after every upload.
- **Storage strategy**: `getStorage()` returns `LocalStorage` or `CloudinaryStorage` depending on `STORAGE`; nothing
  else knows which one is used.

## 3. Frontend

The Learning Engine runs any activity that implements `ActivityPlugin` (today: picture matching), so a new activity
is a new folder that registers itself. Every record (session, answer, sentence) goes through one writer into
IndexedDB, and the sync manager uploads it when there is a connection.

```mermaid
classDiagram
  direction TB

  class ActivityPlugin~Q~ {
    <<interface>>
    +String id
    +name: en, ms
    +buildQuestions(ctx) Q[]
    +assetsFor(question) images, audio
    +promptFor(question) Clip
    +promptWord(question) String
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
  class ActivityRegistry {
    +getActivity(id) ActivityPlugin
    +listActivities() ActivityPlugin[]
  }
  class LearningEngine {
    <<component>>
    -questions
    -index
    -stars
    +begin()
    +finish()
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

  PictureMatchingPlugin ..|> ActivityPlugin
  ActivityRegistry o-- "1..*" ActivityPlugin : registers
  LearningEngine ..> ActivityRegistry : getActivity()
  LearningEngine ..> QuestionProps : gives the activity
  LearningEngine ..> AudioService
  LearningEngine ..> RecordWriter : session, attempts
  LearningEngine ..> Celebrate : star to the counter
  PictureMatchingPlugin ..> ErrorlessPrompt
  ErrorlessPrompt ..> Errorless

  CommunicationBoard ..> BoardArrangement : per screen size
  CommunicationBoard ..> BoardLayout
  CommunicationBoard ..> Sentence
  CommunicationBoard ..> AudioService
  CommunicationBoard ..> RecordWriter : AAC sentence

  LearningEngine ..> ProfileProvider : bundle
  CommunicationBoard ..> ProfileProvider : bundle
  ProfileProvider ..> ChildBundleLoader
  ChildBundleLoader ..> ApiClient : GET /me/bundle
  ChildBundleLoader ..> EchoLinkDb : offline copy
  AuthProvider ..> ApiClient : login
  AuthProvider ..> SyncManager : remember child login
  RecordWriter ..> EchoLinkDb : queue
  RecordWriter ..> SyncManager : sync now
  SyncManager ..> EchoLinkDb : read and mark records
  EchoLinkDb --|> Dexie
  ApiError --|> Error
```

Notes:

- **Plug-in (Open/Closed principle):** the Learning Engine only knows `ActivityPlugin` and `QuestionProps`. Adding an
  activity means a new class that implements them and one line in the registry
  ([ADDING_AN_ACTIVITY.md](ADDING_AN_ACTIVITY.md)).
- **One writer, one queue:** screens never call the API to save a record. `RecordWriter` puts it in IndexedDB
  (`EchoLinkDb.records`) at once, and `SyncManager` uploads queued records in order, retrying until the server has
  them ([OFFLINE_AND_SYNC.md](OFFLINE_AND_SYNC.md)).
- **Pure rules** (`Errorless`, `BoardArrangement`, `BoardLayout`, `Sentence`) have no React or I/O and are unit-tested
  on their own.
- `AudioService` is a single shared instance, so only one voice speaks at a time across the app.
