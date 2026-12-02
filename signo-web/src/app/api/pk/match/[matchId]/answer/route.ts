import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { getMatchForPlayer } from '@/lib/pk/service'
import { logger } from '@/lib/logger'
import { AnswerInput } from '@/lib/pk/pk.schema'
import { submitAnswer } from '@/lib/pk/matchStore'

export async function POST(
  req: Request,
  ctx: { params: Promise<{ matchId: string }> },
) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const { matchId } = await ctx.params

  const parsed = AnswerInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'bad input' }, { status: 400 })
  }

  const access = await getMatchForPlayer(user.id, matchId)
  if (!access.ok) return NextResponse.json({ error: access.code }, { status: access.code === 'NOT_FOUND' ? 404 : 403 })

  try {
    const result = submitAnswer(matchId, user.id, parsed.data.qIndex, parsed.data.choice)
    if (!result.ok) {
      const status =
        result.error === 'no-match' ? 410 :
        result.error === 'wrong-qindex' ? 409 :
        result.error === 'already-answered' ? 409 : 400
      return NextResponse.json({ error: result.error }, { status })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    logger.error({ err }, 'pk.answer: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
