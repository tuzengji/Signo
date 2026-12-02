import { getSessionUser } from '@/lib/auth/session'
import { RoomCode } from '@/lib/pk/pk.schema'
import { isInRoom, subscribeRoom, type RoomEvent } from '@/lib/pk/roomStore'
import { sseOnce, sseStream } from '@/lib/sse'

export const dynamic = 'force-dynamic'

/** 房间里的变化（有人进出、房主改设置、开局）推给房间里的两个人。 */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const user = await getSessionUser()
  if (!user) return new Response('unauthorized', { status: 401 })
  const code = RoomCode.safeParse((await ctx.params).code)
  if (!code.success || !isInRoom(code.data, user.id)) return sseOnce({ type: 'closed' })
  return sseStream<RoomEvent>(req, (send, close) => subscribeRoom(code.data, user.id, (event) => {
    send(event)
    if (event.type === 'closed') close()
  }))
}
