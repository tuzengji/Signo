-- 好友之间的消息（聊天、加油、对战邀请）
CREATE TABLE "FriendMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fromId" TEXT NOT NULL,
    "toId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'text',
    "body" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" DATETIME,
    CONSTRAINT "FriendMessage_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FriendMessage_toId_fkey" FOREIGN KEY ("toId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "FriendMessage_fromId_toId_createdAt_idx" ON "FriendMessage"("fromId", "toId", "createdAt");
CREATE INDEX "FriendMessage_toId_fromId_createdAt_idx" ON "FriendMessage"("toId", "fromId", "createdAt");
CREATE INDEX "FriendMessage_toId_readAt_idx" ON "FriendMessage"("toId", "readAt");
