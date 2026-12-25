-- CreateTable
CREATE TABLE "LevelSuggestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "fromLevel" INTEGER NOT NULL,
    "toLevel" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "evidence" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedById" TEXT,
    "decidedAt" DATETIME,
    CONSTRAINT "LevelSuggestion_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile" ("userId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LevelSuggestion_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_StudentProfile" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT,
    "volume" REAL NOT NULL DEFAULT 0.5,
    "maxVolume" REAL NOT NULL DEFAULT 0.8,
    "animationsOn" BOOLEAN NOT NULL DEFAULT true,
    "matchingChoices" INTEGER NOT NULL DEFAULT 0,
    "learnLevel" INTEGER NOT NULL DEFAULT 1,
    "numbersLevel" INTEGER NOT NULL DEFAULT 1,
    "showWord" TEXT NOT NULL DEFAULT 'after',
    "boardGrid" TEXT NOT NULL DEFAULT '2x2',
    "labelsOn" BOOLEAN NOT NULL DEFAULT true,
    "backgroundPictures" BOOLEAN NOT NULL DEFAULT true,
    "language" TEXT NOT NULL DEFAULT 'en',
    "masteryThreshold" REAL NOT NULL DEFAULT 0.8,
    CONSTRAINT "StudentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StudentProfile_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_StudentProfile" ("animationsOn", "backgroundPictures", "boardGrid", "labelsOn", "language", "masteryThreshold", "matchingChoices", "maxVolume", "teacherId", "userId", "volume") SELECT "animationsOn", "backgroundPictures", "boardGrid", "labelsOn", "language", "masteryThreshold", "matchingChoices", "maxVolume", "teacherId", "userId", "volume" FROM "StudentProfile";
DROP TABLE "StudentProfile";
ALTER TABLE "new_StudentProfile" RENAME TO "StudentProfile";
CREATE TABLE "new_LearningSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "unitId" TEXT,
    "area" TEXT NOT NULL DEFAULT 'learn',
    "level" INTEGER,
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
INSERT INTO "new_LearningSession" ("activityId", "endedAt", "firstTryCorrect", "id", "questionCount", "scriptedPlanId", "starsEarned", "startedAt", "studentId", "unitId") SELECT "activityId", "endedAt", "firstTryCorrect", "id", "questionCount", "scriptedPlanId", "starsEarned", "startedAt", "studentId", "unitId" FROM "LearningSession";
DROP TABLE "LearningSession";
ALTER TABLE "new_LearningSession" RENAME TO "LearningSession";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;


-- Children keep seeing the same number of pictures, now through their level.
-- 2 or 3 pictures become Automatic (0); a teacher's choice of 4 stays 4.
UPDATE "StudentProfile" SET "learnLevel" = 2 WHERE "matchingChoices" >= 3;
UPDATE "StudentProfile" SET "matchingChoices" = 0 WHERE "matchingChoices" IN (2, 3);

-- labelsOn now only controls the Talk board. Labels off = no word in Learn either.
UPDATE "StudentProfile" SET "showWord" = 'never' WHERE "labelsOn" = false;
