import { NextResponse } from 'next/server'
import { ClearReviewInput } from '@/lib/curriculum/learn.schema'
import { completeReview } from '@/lib/vocabulary/review'
import { getSessionUser } from '@/lib/auth/session'
import { logger } from '@/lib/logger'

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const parsed = ClearReviewInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })

  try {
    const result = await completeReview(user.id, parsed.data.sessionId, parsed.data.answers)
    return NextResponse.json(result)
  } catch (err) {
    if (err instanceof Error && ['REVIEW_SESSION_INVALID', 'REVIEW_PROCESSING', 'INCOMPLETE', 'DUPLICATE_QUESTION', 'BAD_QUESTIONS', 'NOT_ALL_CORRECT'].includes(err.message)) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'REVIEW_SESSION_INVALID' ? 403 : 409 })
    }
    logger.error({ err }, 'clear-review: service failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
