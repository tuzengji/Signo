import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { RemoveFriendInput } from '@/lib/social/friends.schema'
import { removeFriend } from '@/lib/social/service'

/** 删除好友。删掉之后互相都不在对方的好友列表里，也不能再发消息。 */
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const parsed = RemoveFriendInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })
  const friend = await prisma.user.findUnique({ where: { friendCode: parsed.data.code }, select: { id: true } })
  if (friend) await removeFriend(user.id, friend.id)
  return NextResponse.json({ ok: true })
}
