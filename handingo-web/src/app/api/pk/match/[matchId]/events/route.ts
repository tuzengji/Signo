import { getSessionUser } from '@/lib/auth/session'
import { getMatchView } from '@/lib/pk/service'
import { getMatch, subscribe, type MatchEvent } from '@/lib/pk/matchStore'
import { sseOnce, sseStream } from '@/lib/sse'

export const dynamic = 'force-dynamic'

export async function GET(req: Request, ctx: { params: Promise<{ matchId: string }> }) {
  const user = await getSessionUser()
  if (!user) return new Response('unauthorized', { status: 401 })
  const { matchId } = await ctx.params
  const view = await getMatchView(user.id, matchId)
  if (!view.ok) return new Response(view.code, { status: view.code === 'NOT_FOUND' ? 404 : 403 })
  if (view.state.phase === 'finished' || !getMatch(matchId)) return sseOnce(view.state)

  return sseStream<MatchEvent>(req, (send, close) => subscribe(matchId, user.id, (event) => {
    send(event)
    if (event.type === 'state' && event.phase === 'finished') close()
  }))
}
