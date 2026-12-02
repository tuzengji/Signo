-- 个人签名。头像沿用已有的 avatarSeed 列，不用加列。
ALTER TABLE "User" ADD COLUMN "bio" TEXT NOT NULL DEFAULT '';
