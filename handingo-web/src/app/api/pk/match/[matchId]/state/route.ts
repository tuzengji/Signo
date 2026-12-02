import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { getMatchView } from '@/lib/pk/service'

export async function GET(_req: Request, ctx: { params: Promise<{ matchId: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const result = await getMatchView(user.id, (await ctx.params).matchId)
  if (!result.ok) return NextResponse.json({ error: result.code }, { status: result.code === 'NOT_FOUND' ? 404 : 403 })
  return NextResponse.json({ meta: result.meta, state: result.state }, { headers: { 'Cache-Control': 'no-store' } })
}
