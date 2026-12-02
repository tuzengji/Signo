import { getSessionUser } from '@/lib/auth/session'
import { getMatchView } from '@/lib/pk/service'
import { getMatch, subscribe } from '@/lib/pk/matchStore'

export const dynamic = 'force-dynamic'
const headers = { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' }
function format(event: { type: string }) { return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n` }

export async function GET(req: Request, ctx: { params: Promise<{ matchId: string }> }) {
  const user = await getSessionUser()
  if (!user) return new Response('unauthorized', { status: 401 })
  const { matchId } = await ctx.params
  const view = await getMatchView(user.id, matchId)
  if (!view.ok) return new Response(view.code, { status: view.code === 'NOT_FOUND' ? 404 : 403 })
  if (view.state.phase === 'finished') return new Response(format(view.state), { headers })

  let cleanup = () => {}
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder()
      let closed = false
      let unsubscribe = () => {}
      cleanup = () => {
        if (closed) return
        closed = true
        unsubscribe()
        if (timer) clearInterval(timer)
        req.signal.removeEventListener('abort', cleanup)
        try { controller.close() } catch {}
      }
      const send = (text: string) => {
        if (!closed) try { controller.enqueue(encoder.encode(text)) } catch { cleanup() }
      }
      const timer = setInterval(() => send(': ping\n\n'), 20_000)
      timer.unref?.()
      req.signal.addEventListener('abort', cleanup, { once: true })
      if (req.signal.aborted) { cleanup(); return }
      send(': connected\n\n')
      if (!getMatch(matchId)) { send(format(view.state)); cleanup(); return }
      unsubscribe = subscribe(matchId, (event) => {
        send(format(event))
        if (event.type === 'finished' || (event.type === 'state' && event.phase === 'finished')) queueMicrotask(cleanup)
      })
    },
    cancel() { cleanup() },
  })
  return new Response(stream, { headers })
}
