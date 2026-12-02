import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { getMatchForPlayer } from '@/lib/pk/service'
import { logger } from '@/lib/logger'
import { submitQuit } from '@/lib/pk/matchStore'

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ matchId: string }> },
) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const { matchId } = await ctx.params

  const access = await getMatchForPlayer(user.id, matchId)
  if (!access.ok) return NextResponse.json({ error: access.code }, { status: access.code === 'NOT_FOUND' ? 404 : 403 })
  try {
    const result = submitQuit(matchId, user.id)
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 410 })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    logger.error({ err }, 'pk.quit: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
