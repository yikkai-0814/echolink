-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_StudentProfile" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT,
    "volume" REAL NOT NULL DEFAULT 0.5,
    "maxVolume" REAL NOT NULL DEFAULT 0.8,
    "animationsOn" BOOLEAN NOT NULL DEFAULT true,
    "matchingChoices" INTEGER NOT NULL DEFAULT 3,
    "boardGrid" TEXT NOT NULL DEFAULT '2x2',
    "labelsOn" BOOLEAN NOT NULL DEFAULT true,
    "backgroundPictures" BOOLEAN NOT NULL DEFAULT true,
    "language" TEXT NOT NULL DEFAULT 'en',
    "masteryThreshold" REAL NOT NULL DEFAULT 0.8,
    CONSTRAINT "StudentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StudentProfile_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_StudentProfile" ("animationsOn", "boardGrid", "labelsOn", "language", "masteryThreshold", "matchingChoices", "maxVolume", "teacherId", "userId", "volume") SELECT "animationsOn", "boardGrid", "labelsOn", "language", "masteryThreshold", "matchingChoices", "maxVolume", "teacherId", "userId", "volume" FROM "StudentProfile";
DROP TABLE "StudentProfile";
ALTER TABLE "new_StudentProfile" RENAME TO "StudentProfile";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
