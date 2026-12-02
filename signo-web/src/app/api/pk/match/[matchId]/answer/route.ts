import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { getMatchForPlayer } from '@/lib/pk/service'
import { logger } from '@/lib/logger'
import { AnswerInput } from '@/lib/pk/pk.schema'
import { submitAnswer, viewFor } from '@/lib/pk/matchStore'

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
      const status = result.error === 'no-match' ? 410 : result.error === 'unknown-user' ? 403 : 409
      return NextResponse.json({ error: result.error }, { status })
    }
    // 答题的人马上拿到这一题的得分和自己的新状态（下一题），不用等推送
    return NextResponse.json({ ok: true, isCorrect: result.isCorrect ?? false, delta: result.delta ?? 0, state: viewFor(matchId, user.id) })
  } catch (err) {
    logger.error({ err }, 'pk.answer: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
