/** uid 是手语多林国用户；pk 是登录时那次通行证会话的指纹（见 passport.ts） */
export type SessionPayload = { uid: string; pk: string }

export type SessionUser = {
  id: string
  username: string
  nickname: string
  friendCode: string
  tier: number
  role: 'user' | 'admin'
}
