import { NextResponse } from 'next/server'
import { GradeQuestionInput, gradeAndRecord } from '@/lib/curriculum/attempts'
import { getSessionUser } from '@/lib/auth/session'
import { logger } from '@/lib/logger'

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const parsed = GradeQuestionInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'bad input' }, { status: 400 })
  }
  try {
    const result = await gradeAndRecord(user.id, parsed.data)
    if (!result) return NextResponse.json({ error: 'question not found' }, { status: 404 })
    return NextResponse.json(result)
  } catch (err) {
    if (err instanceof Error && ['REVIEW_SESSION_INVALID', 'ANSWER_EVENT_CONFLICT'].includes(err.message)) {
      return NextResponse.json({ error: err.message }, { status: 409 })
    }
    logger.error({ err }, 'grade-question: service failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
