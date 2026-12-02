import { prisma } from '@/lib/db'
import { getWeeklyXpByUser } from './weekly'
import { lessonXp, lessonStars, lessonLeaves, reviewLeaves } from '@/lib/curriculum/scoring'
import { bumpStreakOnClear } from './streak'
import { claimDailyQuestIfEligible } from './dailyQuest'
import { awardBadges } from '@/lib/badges/service'
import { settleTeamBonusesForUser } from '@/lib/teams/bonus'
import { beijingIsoDate } from '@/lib/date'
import type { ClearResult, GradedAnswer, OnLessonClearArgs } from './types'
import { transaction, type Transaction } from '@/lib/transaction'

/**
 * 结算关卡 hook：W2 起同时更新 streak / totalXp / weeklyXp。
 * W3 会在此追加 badge 评估。
 */
export async function onLessonClear(
  args: OnLessonClearArgs,
  db?: Transaction,
): Promise<ClearResult> {
  if (!db) return transaction((tx) => onLessonClear(args, tx))
  const { userId, lessonId, graded, totalInLesson } = args
  if (args.practiceId) {
    const previous = await db.lessonClear.findUnique({ where: {
      userId_lessonId_practiceId: { userId, lessonId, practiceId: args.practiceId },
    } })
    if (previous?.resultJson) return JSON.parse(previous.resultJson) as ClearResult
  }
  const correct = graded.reduce((n, g) => n + (g.isCorrect ? 1 : 0), 0)
  const total = totalInLesson

  const xp = lessonXp({ total, correct })
  const stars = lessonStars({ total, correct })
  const leavesEarned = lessonLeaves({ total, correct })

  const clear = await db.lessonClear.create({
    data: { userId, lessonId, stars, practiceId: args.practiceId },
  })

  const today = beijingIsoDate()

  // 读 upsert 前的 DailyStat 作为"今日 quest 是否已领 + previousXp"判定依据
  const prevStat = await db.dailyStat.findUnique({
    where: { userId_date: { userId, date: today } },
  })
  const previousTodayXp = prevStat?.xp ?? 0
  const alreadyClaimed = !!prevStat?.dailyQuestClaimedAt

  await db.dailyStat.upsert({
    where: { userId_date: { userId, date: today } },
    create: { userId, date: today, xp, leaves: leavesEarned, lessonsCleared: 1 },
    update: { xp: { increment: xp }, leaves: { increment: leavesEarned }, lessonsCleared: { increment: 1 } },
  })

  // 每日任务结算（若触发，wrapper 内部会再追加 bonus 到 DailyStat + User）
  const dailyQuest = await claimDailyQuestIfEligible({
    userId,
    today,
    previousXp: previousTodayXp,
    newXp: previousTodayXp + xp,
    alreadyClaimed,
  }, db)

  // 若本次触发了每日任务 → 尝试为所属队伍结算团队加成（若全员都完成且今日未结算）
  const teamBonuses = dailyQuest.event === 'just-crossed'
    ? await settleTeamBonusesForUser(userId, today, db)
    : []

  // 最后再统一更新 User（lesson 本身的 XP + 落叶；bonus 已在 claim 内写过）
  const updatedUser = await db.user.update({
    where: { id: userId },
    data: {
      totalXp: { increment: xp },
      weeklyXp: { increment: xp },
      leaves: { increment: leavesEarned },
    },
    select: { totalXp: true, leaves: true },
  })

  // 连胜推进
  const streak = await bumpStreakOnClear(userId, today, db)

  // 徽章评估（lessonsCleared 需实时 count；刚 create 过一条所以 +1）
  const lessonsCleared = await db.lessonClear.count({ where: { userId } })
  const badgesEarned = await awardBadges(userId, {
    lessonsCleared,
    currentStreak: streak.currentStreak,
    totalXp: updatedUser.totalXp,
    completedReview: false,
    isLessonPerfect: correct === total && total > 0,
  }, db)

  const result: ClearResult = {
    xp,
    correct,
    total,
    stars,
    streak,
    totalXp: updatedUser.totalXp,
    leavesEarned,
    totalLeaves: updatedUser.leaves,
    dailyQuest,
    teamBonuses,
    badgesEarned,
  }
  if (args.practiceId) await db.lessonClear.update({ where: { id: clear.id }, data: { resultJson: JSON.stringify(result) } })
  return result
}

/** Review rewards only. Actual answers were recorded by the per-question endpoint. */
export async function onReviewClear(args: {
  userId: string
  graded: GradedAnswer[]
}, db?: Transaction): Promise<ClearResult> {
  if (!db) return transaction((tx) => onReviewClear(args, tx))
  const { userId, graded } = args
  const correct = graded.reduce((n, g) => n + (g.isCorrect ? 1 : 0), 0)
  const total = graded.length

  // 复习关 XP 按比例给，较正式关稍低（以鼓励先完成正课）：每对 2 XP，全对额外 +3
  const xp = Math.max(0, correct * 2) + (correct === total && total > 0 ? 3 : 0)
  const stars = lessonStars({ total, correct })
  const leavesEarned = reviewLeaves({ total, correct })

  const today = beijingIsoDate()

  const prevStat = await db.dailyStat.findUnique({
    where: { userId_date: { userId, date: today } },
  })
  const previousTodayXp = prevStat?.xp ?? 0
  const alreadyClaimed = !!prevStat?.dailyQuestClaimedAt

  await db.dailyStat.upsert({
    where: { userId_date: { userId, date: today } },
    create: { userId, date: today, xp, leaves: leavesEarned, lessonsCleared: 0 },
    update: { xp: { increment: xp }, leaves: { increment: leavesEarned } },
  })

  const dailyQuest = await claimDailyQuestIfEligible({
    userId,
    today,
    previousXp: previousTodayXp,
    newXp: previousTodayXp + xp,
    alreadyClaimed,
  }, db)

  const teamBonuses = dailyQuest.event === 'just-crossed'
    ? await settleTeamBonusesForUser(userId, today, db)
    : []

  const updated = await db.user.update({
    where: { id: userId },
    data: {
      totalXp: { increment: xp },
      weeklyXp: { increment: xp },
      leaves: { increment: leavesEarned },
    },
    select: { totalXp: true, leaves: true },
  })

  const streak = await bumpStreakOnClear(userId, today, db)

  const lessonsCleared = await db.lessonClear.count({ where: { userId } })
  const badgesEarned = await awardBadges(userId, {
    lessonsCleared,
    currentStreak: streak.currentStreak,
    totalXp: updated.totalXp,
    completedReview: true,
    isLessonPerfect: false,
  }, db)

  return { xp, correct, total, stars, streak, totalXp: updated.totalXp, leavesEarned, totalLeaves: updated.leaves, dailyQuest, teamBonuses, badgesEarned }
}

export async function getTodayXp(userId: string): Promise<number> {
  const stat = await prisma.dailyStat.findUnique({
    where: { userId_date: { userId, date: beijingIsoDate() } },
  })
  return stat?.xp ?? 0
}

export type UserProgressSummary = {
  todayXp: number
  totalXp: number
  weeklyXp: number
  leaves: number
  currentStreak: number
  bestStreak: number
  tier: number
  lessonsClearedTotal: number
  /** 今日是否已领取每日任务奖励 */
  dailyQuestClaimed: boolean
}

export async function getUserProgress(userId: string): Promise<UserProgressSummary> {
  const [u, todayStat, clearsCount, weekly] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        totalXp: true,
        weeklyXp: true,
        leaves: true,
        currentStreak: true,
        bestStreak: true,
        tier: true,
      },
    }),
    prisma.dailyStat.findUnique({
      where: { userId_date: { userId, date: beijingIsoDate() } },
    }),
    prisma.lessonClear.count({ where: { userId } }),
    getWeeklyXpByUser([userId]),
  ])
  if (!u) throw new Error('getUserProgress: user not found')
  return {
    todayXp: todayStat?.xp ?? 0,
    totalXp: u.totalXp,
    weeklyXp: weekly.get(userId) ?? 0,
    leaves: u.leaves,
    currentStreak: u.currentStreak,
    bestStreak: u.bestStreak,
    tier: u.tier,
    lessonsClearedTotal: clearsCount,
    dailyQuestClaimed: !!todayStat?.dailyQuestClaimedAt,
  }
}

export type LessonProgressMap = Record<string, { stars: number; clearedAt: Date }>

/** 用户每关最佳通关记录（按星级取最高，stars 相同则取最早一次） */
export async function getLessonProgressMap(userId: string): Promise<LessonProgressMap> {
  const clears = await prisma.lessonClear.findMany({
    where: { userId },
    orderBy: [{ lessonId: 'asc' }, { stars: 'desc' }, { clearedAt: 'asc' }],
    select: { lessonId: true, stars: true, clearedAt: true },
  })
  const map: LessonProgressMap = {}
  for (const c of clears) {
    if (!map[c.lessonId]) {
      map[c.lessonId] = { stars: c.stars, clearedAt: c.clearedAt }
    }
  }
  return map
}

export type LeaderRow = {
  rank: number
  userId: string
  nickname: string
  friendCode: string
  tier: number
  avatar: string
  weeklyXp: number
}

export async function getWeeklyLeaders(limit = 20): Promise<LeaderRow[]> {
  const weekly = await getWeeklyXpByUser()
  const ids = [...weekly].filter(([, xp]) => xp > 0).map(([id]) => id)
  if (!ids.length) return []
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, nickname: true, friendCode: true, tier: true, avatarSeed: true },
  })
  users.sort((a, b) => (weekly.get(b.id) ?? 0) - (weekly.get(a.id) ?? 0))
  return users.slice(0, limit).map((u, i) => ({
    rank: i + 1, userId: u.id, nickname: u.nickname,
    friendCode: u.friendCode, tier: u.tier, avatar: u.avatarSeed, weeklyXp: weekly.get(u.id) ?? 0,
  }))
}

/** 期末考试一键通关：为该章节里所有"未通关"的关卡逐个调 onLessonClear，
 *  这里只结算奖励与通关，不把跳过的题目写入答题历史。
 *  本本分明地走奖励链。该函数本身不写 UnitFinalExamPass —— 调用方（/api/exam/pass）
 *  在调用本函数之前先 tryRecordUnitPass，以数据库唯一约束防止重复结算。 */
export async function onUnitExamPass(args: {
  userId: string
  unitId: string
}, db?: Transaction): Promise<{
  clearedLessonIds: string[]
  results: ClearResult[]
}> {
  if (!db) return transaction((tx) => onUnitExamPass(args, tx))
  const { userId, unitId } = args
  const lessons = await db.lesson.findMany({
    where: { unitId },
    select: { id: true, order: true },
    orderBy: { order: 'asc' },
  })
  const clears = await db.lessonClear.findMany({
    where: { userId, lesson: { unitId } },
    select: { lessonId: true },
  })
  const cleared = new Set(clears.map((c) => c.lessonId))
  const todo = lessons.filter((l) => !cleared.has(l.id))

  const results: ClearResult[] = []
  const clearedLessonIds: string[] = []
  for (const l of todo) {
    const qs = await db.question.findMany({
      where: { lessonId: l.id },
      select: { id: true, answerIndex: true },
    })
    if (qs.length === 0) continue
    const graded: GradedAnswer[] = qs.map((q) => ({
      questionId: q.id,
      choice: q.answerIndex,
      msSpent: 0,
      isCorrect: true,
    }))
    const result = await onLessonClear({
      userId,
      lessonId: l.id,
      graded,
      totalInLesson: qs.length,
    }, db)
    results.push(result)
    clearedLessonIds.push(l.id)
  }
  return { clearedLessonIds, results }
}

/** Claim the unit and settle all of its lessons together; failures leave neither behind. */
export async function settleUnitExam(userId: string, unitId: string) {
  return transaction(async (db) => {
    if (await db.unitFinalExamPass.findUnique({ where: { userId_unitId: { userId, unitId } } })) {
      return { ok: false as const, code: 'UNIT_ALREADY_PASSED' as const }
    }
    await db.unitFinalExamPass.create({ data: { userId, unitId, date: beijingIsoDate() } })
    return { ok: true as const, ...await onUnitExamPass({ userId, unitId }, db) }
  })
}
