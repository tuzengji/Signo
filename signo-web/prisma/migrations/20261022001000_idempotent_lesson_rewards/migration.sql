ALTER TABLE "LessonClear" ADD COLUMN "practiceId" TEXT;
ALTER TABLE "LessonClear" ADD COLUMN "resultJson" TEXT;
CREATE UNIQUE INDEX "LessonClear_userId_lessonId_practiceId_key" ON "LessonClear"("userId", "lessonId", "practiceId");
