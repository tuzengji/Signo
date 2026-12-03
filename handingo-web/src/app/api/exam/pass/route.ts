import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { getLockedUnitIds, getNewlyUnlockedUnits, validateExamAnswers } from '@/lib/curriculum/service'
import { ExamPassInput } from '@/lib/curriculum/exam.schema'
import { recordSubmittedAnswers } from '@/lib/curriculum/attempts'
import { logger } from '@/lib/logger'
import { settleUnitExam } from '@/lib/progress/service'
import { getUnitPassDate } from '@/lib/progress/finalExam'

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const parsed = ExamPassInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'bad input' }, { status: 400 })
  }
  const { unitId, answers } = parsed.data

  try {
    if (await getUnitPassDate(user.id, unitId)) {
      return NextResponse.json({ error: 'UNIT_ALREADY_PASSED' }, { status: 409 })
    }
    const lockedBefore = await getLockedUnitIds(user.id)
    if (lockedBefore.includes(unitId)) {
      return NextResponse.json({ error: 'UNIT_LOCKED' }, { status: 403 })
    }
    const error = await validateExamAnswers(unitId, answers)
    if (error) {
      return NextResponse.json({ error }, { status: error === 'BAD_QUESTIONS' ? 400 : 409 })
    }

    await recordSubmittedAnswers(user.id, parsed.data.practiceId ?? `exam-${unitId}`, 'exam', answers)
    const passResult = await settleUnitExam(user.id, unitId)
    if (!passResult.ok) return NextResponse.json({ error: passResult.code }, { status: 409 })

    const xpDelta = passResult.results.reduce((n, r) => n + r.xp + r.dailyQuest.bonusXp + r.teamBonuses.reduce((sum, grant) => sum + grant.xpCredited, 0), 0)
    const leavesDelta = passResult.results.reduce((n, r) => n + r.leavesEarned + r.dailyQuest.bonusLeaves, 0)
    return NextResponse.json({
      clearedLessonIds: passResult.clearedLessonIds,
      lessonsCleared: passResult.clearedLessonIds.length,
      xpDelta,
      leavesDelta,
      unlockedUnits: await getNewlyUnlockedUnits(user.id, lockedBefore),
    })
  } catch (err) {
    logger.error({ err }, 'exam.pass: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
