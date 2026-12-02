/* 头像：一组像素小动物（猫、狗、兔子、熊、狐狸、仓鼠、小鸟……每种有几个品种）。
 * 图在 public/art/avatars/<key>.svg，和下面这份名单一起由 scripts/build-avatars.py 画出来。
 * 选的是哪一只存在 User.avatarSeed 里；没选过的人（库里是 "default"）用橘猫。 */
import { AVATAR_LIST, AVATAR_SPECIES } from './avatars.generated'

export const AVATARS = AVATAR_LIST
export { AVATAR_SPECIES }

export type AvatarKey = typeof AVATAR_LIST[number]['key']
export type AvatarSpecies = typeof AVATAR_SPECIES[number]['key']
export const AVATAR_KEYS = AVATAR_LIST.map((a) => a.key) as [AvatarKey, ...AvatarKey[]]
export const DEFAULT_AVATAR: AvatarKey = 'cat-orange'

/** 第一版只有六只猫，库里存的是这些短名字。 */
const LEGACY: Record<string, AvatarKey> = {
  orange: 'cat-orange', black: 'cat-black', white: 'cat-white', grey: 'cat-blue', cow: 'cat-cow', siamese: 'cat-siamese',
}

/** 把库里存的值换成一只确实存在的小动物。 */
export function avatarKey(seed: string | null | undefined): AvatarKey {
  if (!seed) return DEFAULT_AVATAR
  return AVATAR_LIST.find((a) => a.key === seed)?.key ?? LEGACY[seed] ?? DEFAULT_AVATAR
}

export function avatarInfo(seed: string | null | undefined) {
  const key = avatarKey(seed)
  return AVATAR_LIST.find((a) => a.key === key)!
}
