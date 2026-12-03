import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { logger } from '@/lib/logger'
import { getExamPoolForUnit, getExamUnit, isUnitUnlockedForUser } from '@/lib/curriculum/service'
import { ExamPoolInput } from '@/lib/curriculum/exam.schema'
import { getUnitPassDate } from '@/lib/progress/finalExam'

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const parsed = ExamPoolInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'bad input' }, { status: 400 })
  }
  try {
    if (await getUnitPassDate(user.id, parsed.data.unitId)) {
      return NextResponse.json({ error: 'UNIT_ALREADY_PASSED' }, { status: 409 })
    }
    if (!await getExamUnit(parsed.data.unitId)) {
      return NextResponse.json({ error: 'UNIT_NOT_FOUND' }, { status: 404 })
    }
    if (!await isUnitUnlockedForUser(user.id, parsed.data.unitId)) {
      return NextResponse.json({ error: 'UNIT_LOCKED' }, { status: 403 })
    }
    const questions = await getExamPoolForUnit(parsed.data.unitId)
    if (questions.length === 0) {
      return NextResponse.json({ error: 'NOT_ENOUGH_QUESTIONS' }, { status: 409 })
    }
    return NextResponse.json({ questions })
  } catch (err) {
    logger.error({ err }, 'exam.pool: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
