-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_VoicePack" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "promptTemplate" TEXT NOT NULL DEFAULT 'Find the {label}',
    "phraseTexts" TEXT NOT NULL DEFAULT '{}'
);
INSERT INTO "new_VoicePack" ("id", "key", "language", "name") SELECT "id", "key", "language", "name" FROM "VoicePack";
DROP TABLE "VoicePack";
ALTER TABLE "new_VoicePack" RENAME TO "VoicePack";
CREATE UNIQUE INDEX "VoicePack_key_key" ON "VoicePack"("key");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
