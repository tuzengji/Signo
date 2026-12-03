-- DropIndex
DROP INDEX "UnitFinalExamPass_userId_date_key";

-- CreateIndex
CREATE INDEX "UnitFinalExamPass_userId_date_idx" ON "UnitFinalExamPass"("userId", "date");
