ALTER TABLE "User" ADD COLUMN "passportId" TEXT;
CREATE UNIQUE INDEX "User_passportId_key" ON "User"("passportId");
