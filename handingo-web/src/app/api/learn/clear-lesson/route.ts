import { NextResponse } from 'next/server'
import { ClearLessonInput } from '@/lib/curriculum/learn.schema'
import { countUnitCredits, getQuestionsMapForLesson, isLessonUnlockedForUser } from '@/lib/curriculum/service'
import { validateCompleteCorrectAnswers } from '@/lib/curriculum/clearValidation'
import { onLessonClear } from '@/lib/progress/service'
import { getSessionUser } from '@/lib/auth/session'
import { logger } from '@/lib/logger'
import { recordSubmittedAnswers } from '@/lib/curriculum/attempts'

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const parsed = ClearLessonInput.safeParse(
    await req.json().catch(() => null),
  )
  if (!parsed.success) {
    return NextResponse.json({ error: 'bad input' }, { status: 400 })
  }

  const { lessonId, answers } = parsed.data

  try {
    const unlocked = await isLessonUnlockedForUser(user.id, lessonId)
    if (!unlocked) {
      return NextResponse.json({ error: 'lesson locked' }, { status: 403 })
    }

    const correctMap = await getQuestionsMapForLesson(lessonId)
    if (correctMap.size === 0) {
      return NextResponse.json({ error: 'lesson not found' }, { status: 404 })
    }

    const validation = validateCompleteCorrectAnswers(correctMap, answers)
    if (!validation.ok) {
      const status = validation.code === 'NOT_ALL_CORRECT' ? 409 : 400
      return NextResponse.json({ error: validation.code }, { status })
    }

    const creditsBefore = await countUnitCredits(user.id)
    if (parsed.data.practiceId) await recordSubmittedAnswers(user.id, parsed.data.practiceId, 'lesson', answers)
    const result = await onLessonClear({
      userId: user.id,
      lessonId,
      practiceId: parsed.data.practiceId,
      graded: validation.graded,
      totalInLesson: correctMap.size,
    })
    const credits = await countUnitCredits(user.id)
    return NextResponse.json(credits > creditsBefore ? { ...result, unitCredits: credits } : result)
  } catch (err) {
    logger.error({ err }, 'clear-lesson: service failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
