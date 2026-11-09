-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "role" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "passwordHash" TEXT,
    "avatarUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "StudentProfile" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT,
    "volume" REAL NOT NULL DEFAULT 0.5,
    "maxVolume" REAL NOT NULL DEFAULT 0.8,
    "animationsOn" BOOLEAN NOT NULL DEFAULT true,
    "matchingChoices" INTEGER NOT NULL DEFAULT 3,
    "boardGrid" TEXT NOT NULL DEFAULT '2x2',
    "labelsOn" BOOLEAN NOT NULL DEFAULT true,
    "language" TEXT NOT NULL DEFAULT 'en',
    "masteryThreshold" REAL NOT NULL DEFAULT 0.8,
    CONSTRAINT "StudentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StudentProfile_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BoardFolder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameMs" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Unit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameMs" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Card" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "labelEn" TEXT NOT NULL,
    "labelMs" TEXT,
    "imageUrl" TEXT NOT NULL,
    "unitId" TEXT,
    "folderId" TEXT,
    "isCore" BOOLEAN NOT NULL DEFAULT false,
    "coreOrder" INTEGER,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Card_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Card_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "BoardFolder" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Card_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VoicePack" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "AudioClip" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "voicePackId" TEXT NOT NULL,
    "cardId" TEXT,
    "kind" TEXT NOT NULL,
    "phraseKey" TEXT,
    "url" TEXT NOT NULL,
    CONSTRAINT "AudioClip_voicePackId_fkey" FOREIGN KEY ("voicePackId") REFERENCES "VoicePack" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AudioClip_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UnitAssignment" (
    "studentId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "assignedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("studentId", "unitId"),
    CONSTRAINT "UnitAssignment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile" ("userId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UnitAssignment_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UnlockedCard" (
    "studentId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "unlockedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("studentId", "cardId"),
    CONSTRAINT "UnlockedCard_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile" ("userId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UnlockedCard_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ScriptedPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "questions" TEXT NOT NULL,
    "consumedAt" DATETIME,
    CONSTRAINT "ScriptedPlan_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile" ("userId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScriptedPlan_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LearningSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "scriptedPlanId" TEXT,
    "startedAt" DATETIME NOT NULL,
    "endedAt" DATETIME,
    "questionCount" INTEGER NOT NULL,
    "firstTryCorrect" INTEGER NOT NULL DEFAULT 0,
    "starsEarned" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "LearningSession_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile" ("userId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LearningSession_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Attempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "targetCardId" TEXT NOT NULL,
    "firstSelectedCardId" TEXT NOT NULL,
    "firstTryCorrect" BOOLEAN NOT NULL,
    "wrongTaps" INTEGER NOT NULL,
    "hintLevel" INTEGER NOT NULL,
    "responseMs" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL,
    CONSTRAINT "Attempt_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "LearningSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MasterySuggestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "evidence" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedById" TEXT,
    "decidedAt" DATETIME,
    CONSTRAINT "MasterySuggestion_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile" ("userId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MasterySuggestion_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MasterySuggestion_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AacEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "cardIds" TEXT NOT NULL,
    "sentenceText" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL,
    CONSTRAINT "AacEvent_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile" ("userId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "BoardFolder_key_key" ON "BoardFolder"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Unit_key_key" ON "Unit"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Card_key_key" ON "Card"("key");

-- CreateIndex
CREATE UNIQUE INDEX "VoicePack_key_key" ON "VoicePack"("key");

-- CreateIndex
CREATE INDEX "AudioClip_voicePackId_kind_idx" ON "AudioClip"("voicePackId", "kind");

-- CreateIndex
CREATE INDEX "Attempt_sessionId_idx" ON "Attempt"("sessionId");

-- CreateIndex
CREATE INDEX "Attempt_targetCardId_idx" ON "Attempt"("targetCardId");
