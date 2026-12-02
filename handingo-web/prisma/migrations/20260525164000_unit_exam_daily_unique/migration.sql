-- Enforce "one final exam pass per user per Beijing date" at the database level.
DROP INDEX "UnitFinalExamPass_userId_date_idx";
CREATE UNIQUE INDEX "UnitFinalExamPass_userId_date_key" ON "UnitFinalExamPass"("userId", "date");
