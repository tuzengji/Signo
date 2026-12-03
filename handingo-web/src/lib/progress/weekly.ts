import { prisma } from '@/lib/db'
import { beijingWeekRange } from '@/lib/date'

/** Read dated XP rather than the legacy counter, which was never reset. */
export async function getWeeklyXpByUser(userIds?: string[], now = new Date()) {
  const range = beijingWeekRange(now)
  const rows = await prisma.dailyStat.groupBy({
    by: ['userId'],
    where: { date: { gte: range.start, lte: range.end }, ...(userIds ? { userId: { in: userIds } } : {}) },
    _sum: { xp: true },
  })
  return new Map(rows.map((row) => [row.userId, row._sum.xp ?? 0]))
}
