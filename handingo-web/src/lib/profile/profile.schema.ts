import { z } from 'zod'
import { AVATAR_KEYS } from './avatars'

export const NICKNAME_MAX = 20
export const BIO_MAX = 40

/** 昵称和签名都只有一行：换行、连续空白收成一个空格。 */
const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim()

export const Nickname = z.string().transform(oneLine).pipe(z.string().min(1).max(NICKNAME_MAX))
export const Bio = z.string().transform(oneLine).pipe(z.string().max(BIO_MAX))

/** 改资料：三项都可以不传，只改传了的。 */
export const ProfileInput = z.object({
  nickname: Nickname.optional(),
  bio: Bio.optional(),
  avatar: z.enum(AVATAR_KEYS).optional(),
})
export type ProfileInput = z.infer<typeof ProfileInput>
