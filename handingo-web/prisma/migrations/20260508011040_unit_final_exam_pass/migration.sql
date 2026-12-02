-- CreateTable
CREATE TABLE "UnitFinalExamPass" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "passedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UnitFinalExamPass_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "UnitFinalExamPass_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "UnitFinalExamPass_userId_date_idx" ON "UnitFinalExamPass"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "UnitFinalExamPass_userId_unitId_key" ON "UnitFinalExamPass"("userId", "unitId");
