-- AlterTable
ALTER TABLE "StudentProfile" ADD COLUMN     "learnLevel" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "numbersLevel" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "showWord" TEXT NOT NULL DEFAULT 'after',
ALTER COLUMN "matchingChoices" SET DEFAULT 0;

-- AlterTable
ALTER TABLE "LearningSession" ADD COLUMN     "area" TEXT NOT NULL DEFAULT 'learn',
ADD COLUMN     "level" INTEGER,
ALTER COLUMN "unitId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "LevelSuggestion" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "fromLevel" INTEGER NOT NULL,
    "toLevel" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "evidence" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "LevelSuggestion_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "LevelSuggestion" ADD CONSTRAINT "LevelSuggestion_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LevelSuggestion" ADD CONSTRAINT "LevelSuggestion_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Children keep seeing the same number of pictures, now through their level.
-- 2 or 3 pictures become Automatic (0); a teacher's choice of 4 stays 4.
UPDATE "StudentProfile" SET "learnLevel" = 2 WHERE "matchingChoices" >= 3;
UPDATE "StudentProfile" SET "matchingChoices" = 0 WHERE "matchingChoices" IN (2, 3);

-- labelsOn now only controls the Talk board. Labels off = no word in Learn either.
UPDATE "StudentProfile" SET "showWord" = 'never' WHERE "labelsOn" = false;
