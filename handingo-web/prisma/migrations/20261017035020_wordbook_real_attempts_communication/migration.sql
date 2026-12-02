-- AlterTable
ALTER TABLE "Question" ADD COLUMN "contextText" TEXT;

-- CreateTable
CREATE TABLE "ReviewSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "unitId" TEXT,
    "questionIdsJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    "resultJson" TEXT,
    CONSTRAINT "ReviewSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Attempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "answeredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "msSpent" INTEGER NOT NULL,
    "choice" INTEGER,
    "origin" TEXT NOT NULL DEFAULT 'legacy',
    "practiceId" TEXT,
    "eventId" TEXT,
    CONSTRAINT "Attempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Attempt_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Attempt" ("answeredAt", "id", "isCorrect", "msSpent", "questionId", "userId") SELECT "answeredAt", "id", "isCorrect", "msSpent", "questionId", "userId" FROM "Attempt";
DROP TABLE "Attempt";
ALTER TABLE "new_Attempt" RENAME TO "Attempt";
CREATE UNIQUE INDEX "Attempt_eventId_key" ON "Attempt"("eventId");
CREATE INDEX "Attempt_userId_answeredAt_idx" ON "Attempt"("userId", "answeredAt");
CREATE INDEX "Attempt_userId_practiceId_idx" ON "Attempt"("userId", "practiceId");
CREATE TABLE "new_Lesson" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "unitId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'vocabulary',
    CONSTRAINT "Lesson_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Lesson" ("id", "order", "title", "unitId") SELECT "id", "order", "title", "unitId" FROM "Lesson";
DROP TABLE "Lesson";
ALTER TABLE "new_Lesson" RENAME TO "Lesson";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "ReviewSession_userId_createdAt_idx" ON "ReviewSession"("userId", "createdAt");
-- Keep historical unlock rows for auditing, but do not count them as observed learning.
UPDATE "Attempt" SET "origin" = 'unit-unlock'
WHERE "isCorrect" = 1 AND "msSpent" = 0 AND EXISTS (
  SELECT 1 FROM "Question" q JOIN "Lesson" l ON l.id = q."lessonId"
  JOIN "UnitFinalExamPass" p ON p."unitId" = l."unitId"
  WHERE q.id = "Attempt"."questionId" AND p."userId" = "Attempt"."userId"
);
