import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { logger } from '@/lib/logger'
import { RoomCode } from '@/lib/pk/pk.schema'
import { startRoomMatch } from '@/lib/pk/service'

/** 房主点开始。 */
export async function POST(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const code = RoomCode.safeParse((await ctx.params).code)
  if (!code.success) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 })
  try {
    const result = await startRoomMatch(code.data, user.id)
    if (!result.ok) return NextResponse.json({ error: result.code }, { status: result.code === 'NOT_FOUND' ? 404 : result.code === 'NOT_HOST' ? 403 : 409 })
    return NextResponse.json({ matchId: result.matchId })
  } catch (err) {
    logger.error({ err }, 'pk.room.start: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
