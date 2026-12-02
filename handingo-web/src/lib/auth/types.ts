import type { AvatarKey } from '@/lib/profile/avatars'

/** uid 是手语多邻国用户；pk 是登录时那次通行证会话的指纹（见 passport.ts） */
export type SessionPayload = { uid: string; pk: string }

export type SessionUser = {
  id: string
  username: string
  nickname: string
  friendCode: string
  tier: number
  /** 头像是哪只像素小猫 */
  avatar: AvatarKey
  role: 'user' | 'admin'
}
