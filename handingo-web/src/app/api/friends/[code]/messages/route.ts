import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'
import { listMessages, sendMessage } from '@/lib/social/chat'
import { SendMessageInput } from '@/lib/social/friends.schema'
import { isFriend } from '@/lib/social/service'

type Context = { params: Promise<{ code: string }> }

async function friendOf(userId: string, code: string) {
  const friend = await prisma.user.findUnique({ where: { friendCode: code.toUpperCase() }, select: { id: true } })
  return friend && await isFriend(userId, friend.id) ? friend : null
}

/** 和这位好友的消息。?after=<ISO 时间> 只要那之后的（聊天页每隔几秒问一次）。 */
export async function GET(req: Request, { params }: Context) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const friend = await friendOf(user.id, (await params).code)
  if (!friend) return NextResponse.json({ error: 'not friends' }, { status: 403 })
  const raw = new URL(req.url).searchParams.get('after')
  const after = raw ? new Date(raw) : undefined
  return NextResponse.json({ messages: await listMessages(user.id, friend.id, after && !Number.isNaN(+after) ? after : undefined) })
}

/** 发一条：一句话、加油，或者对战邀请。 */
export async function POST(req: Request, { params }: Context) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const parsed = SendMessageInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })
  const friend = await friendOf(user.id, (await params).code)
  if (!friend) return NextResponse.json({ error: 'NOT_FRIENDS' }, { status: 403 })
  try {
    const result = await sendMessage(user.id, friend.id, parsed.data.kind, parsed.data.body)
    if (!result.ok) return NextResponse.json({ error: result.code }, { status: result.code === 'TOO_FAST' ? 429 : result.code === 'NOT_FRIENDS' ? 403 : 400 })
    return NextResponse.json({ message: result.message })
  } catch (err) {
    logger.error({ err }, 'friends.message: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
