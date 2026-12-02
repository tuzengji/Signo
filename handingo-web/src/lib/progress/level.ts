/* 等级：累计 XP 攒够了就换下一只小动物（一共 7 级）。
 * 等级存在 User.tier 里，登录的人每次打开页面时按累计 XP 校正一次（见 auth/session.ts）。 */

/** 到达第 n 级需要的累计 XP（下标 0 是第 1 级）。 */
export const LEVEL_XP = [0, 50, 150, 400, 900, 1800, 3500] as const
export const MAX_LEVEL = LEVEL_XP.length

export function levelForXp(totalXp: number): number {
  let level = 1
  for (let i = 1; i < LEVEL_XP.length; i++) if (totalXp >= LEVEL_XP[i]) level = i + 1
  return level
}

export type LevelProgress = {
  level: number
  /** 这一级里已经攒了多少、这一级一共要攒多少；满级时两个数相等 */
  gained: number
  span: number
  /** 离下一级还差多少 XP；满级时为 0 */
  remaining: number
  /** 0 到 100 */
  percent: number
  max: boolean
}

export function levelProgress(totalXp: number): LevelProgress {
  const level = levelForXp(totalXp)
  if (level >= MAX_LEVEL) return { level, gained: 1, span: 1, remaining: 0, percent: 100, max: true }
  const floor = LEVEL_XP[level - 1]
  const next = LEVEL_XP[level]
  const gained = Math.max(0, totalXp - floor)
  const span = next - floor
  return { level, gained, span, remaining: next - totalXp, percent: Math.min(100, Math.round((gained / span) * 100)), max: false }
}
