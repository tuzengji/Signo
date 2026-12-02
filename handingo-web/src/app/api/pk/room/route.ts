import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { RoomCreateInput } from '@/lib/pk/pk.schema'
import { createRoom } from '@/lib/pk/roomStore'

/** 开一个房间，返回房间号。 */
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const parsed = RoomCreateInput.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })
  const room = createRoom({ id: user.id, nickname: user.nickname, tier: user.tier, avatar: user.avatar }, parsed.data.theme, parsed.data.difficulty)
  return NextResponse.json({ code: room.code })
}
