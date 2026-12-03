import { cache } from 'react'
import { prisma } from '@/lib/db'
import { beijingIsoDate } from '@/lib/date'

export type Hud = {
  /** 现在还连着的连胜天数；昨天和今天都没学就是 0 */
  streak: number
  /** 今天已经学过了，火是亮的 */
  streakLit: boolean
  leaves: number
  totalXp: number
}

/** 顶栏和首页用的几项数字。库里的连胜天数要到下次通关才会清零，这里按日期算出实际还连着几天。 */
export const getHud = cache(readHud)

async function readHud(userId: string): Promise<Hud | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currentStreak: true, lastClearDate: true, leaves: true, totalXp: true },
  })
  if (!user) return null
  const today = beijingIsoDate()
  const yesterday = beijingIsoDate(new Date(Date.now() - 24 * 60 * 60 * 1000))
  const alive = user.lastClearDate === today || user.lastClearDate === yesterday
  return { streak: alive ? user.currentStreak : 0, streakLit: user.lastClearDate === today, leaves: user.leaves, totalXp: user.totalXp }
}

export type WeekDay = { label: string; lit: boolean; today: boolean }

const LABELS = ['一', '二', '三', '四', '五', '六', '日']

/** 这一周（周一到周日）哪几天学过。 */
export async function getWeekActivity(userId: string): Promise<WeekDay[]> {
  const today = beijingIsoDate()
  const monday = new Date(`${today}T00:00:00Z`)
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7)
  const dates = LABELS.map((_, i) => {
    const day = new Date(monday)
    day.setUTCDate(monday.getUTCDate() + i)
    return day.toISOString().slice(0, 10)
  })
  const rows = await prisma.dailyStat.findMany({
    where: { userId, date: { gte: dates[0], lte: dates[6] }, OR: [{ lessonsCleared: { gt: 0 } }, { leaves: { gt: 0 } }] },
    select: { date: true },
  })
  const learned = new Set(rows.map((row) => row.date))
  return dates.map((date, i) => ({ label: LABELS[i], lit: learned.has(date), today: date === today }))
}
