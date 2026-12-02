/* 头像：几只像素小猫，图在 public/art/avatars/（由 scripts/build-avatars.py 画出来）。
 * 选的是哪一只存在 User.avatarSeed 里；没选过的人（库里是 "default"）用橘猫。 */

export const AVATARS = [
  { key: 'orange', label: '橘猫', plate: 'var(--color-peach)' },
  { key: 'black', label: '黑猫', plate: 'var(--color-lilac)' },
  { key: 'white', label: '白猫', plate: 'var(--color-sky)' },
  { key: 'grey', label: '蓝猫', plate: 'var(--color-sage)' },
  { key: 'cow', label: '奶牛猫', plate: 'var(--color-butter)' },
  { key: 'siamese', label: '暹罗猫', plate: 'var(--color-leaf)' },
] as const

export type AvatarKey = typeof AVATARS[number]['key']
export const AVATAR_KEYS = AVATARS.map((a) => a.key) as [AvatarKey, ...AvatarKey[]]
export const DEFAULT_AVATAR: AvatarKey = 'orange'

/** 把库里存的值换成一只确实存在的猫。 */
export function avatarKey(seed: string | null | undefined): AvatarKey {
  return AVATARS.find((a) => a.key === seed)?.key ?? DEFAULT_AVATAR
}

export function avatarInfo(seed: string | null | undefined) {
  const key = avatarKey(seed)
  return AVATARS.find((a) => a.key === key)!
}
