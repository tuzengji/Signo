-- 错题本：同学自己点「加入错题本」收下的题目
CREATE TABLE "MistakeNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MistakeNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "MistakeNote_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "MistakeNote_userId_questionId_key" ON "MistakeNote"("userId", "questionId");
CREATE INDEX "MistakeNote_userId_createdAt_idx" ON "MistakeNote"("userId", "createdAt");
