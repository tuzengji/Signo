import { prisma } from '@/lib/db'
import { transaction } from '@/lib/transaction'
import { avatarKey, type AvatarKey } from './avatars'
import type { ProfileInput } from './profile.schema'

export type MyProfile = { nickname: string; bio: string; avatar: AvatarKey }

export async function getMyProfile(userId: string): Promise<MyProfile | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { nickname: true, bio: true, avatarSeed: true } })
  return user ? { nickname: user.nickname, bio: user.bio, avatar: avatarKey(user.avatarSeed) } : null
}

/** 改昵称、个人签名、头像。只改传进来的那几项。 */
export async function updateMyProfile(userId: string, input: ProfileInput): Promise<MyProfile> {
  const user = await transaction((db) => db.user.update({
    where: { id: userId },
    data: {
      ...(input.nickname !== undefined ? { nickname: input.nickname } : {}),
      ...(input.bio !== undefined ? { bio: input.bio } : {}),
      ...(input.avatar !== undefined ? { avatarSeed: input.avatar } : {}),
    },
    select: { nickname: true, bio: true, avatarSeed: true },
  }))
  return { nickname: user.nickname, bio: user.bio, avatar: avatarKey(user.avatarSeed) }
}
