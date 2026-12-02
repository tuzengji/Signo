import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { RoomCode, RoomConfigInput } from '@/lib/pk/pk.schema'
import { configureRoom, joinRoom, leaveRoom } from '@/lib/pk/roomStore'

type Ctx = { params: Promise<{ code: string }> }

async function enter(ctx: Ctx) {
  const user = await getSessionUser()
  if (!user) return { error: NextResponse.json({ error: 'unauthorized' }, { status: 401 }) }
  const code = RoomCode.safeParse((await ctx.params).code)
  if (!code.success) return { error: NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 }) }
  return { user, code: code.data }
}

/** 进房间（房主和已经在里面的人再进，等于回到房间）。 */
export async function POST(_req: Request, ctx: Ctx) {
  const at = await enter(ctx)
  if (at.error) return at.error
  const result = joinRoom(at.code, { id: at.user.id, nickname: at.user.nickname, tier: at.user.tier, avatar: at.user.avatar })
  if (!result.ok) return NextResponse.json({ error: result.code }, { status: result.code === 'NOT_FOUND' ? 404 : 409 })
  return NextResponse.json({ room: result.room, selfId: at.user.id })
}

/** 房主改主题或难度。 */
export async function PATCH(req: Request, ctx: Ctx) {
  const at = await enter(ctx)
  if (at.error) return at.error
  const parsed = RoomConfigInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })
  const room = configureRoom(at.code, at.user.id, parsed.data)
  if (!room) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  return NextResponse.json({ room })
}

/** 离开房间。 */
export async function DELETE(_req: Request, ctx: Ctx) {
  const at = await enter(ctx)
  if (at.error) return at.error
  leaveRoom(at.code, at.user.id)
  return new NextResponse(null, { status: 204 })
}
