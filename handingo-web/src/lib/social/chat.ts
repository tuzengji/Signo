import { prisma } from '@/lib/db'
import { isFriend } from './service'

/* 好友之间的消息。只有互为好友才能发；删掉好友之后对方就发不过来了。
 * 三种：text 一句话，cheer「加油」，room 对战邀请（body 是 4 位房间号）。 */

export const MESSAGE_MAX = 200
/** 一分钟里最多发这么多条，防刷屏 */
export const MESSAGES_PER_MINUTE = 20
const KEEP = 200

export type MessageKind = 'text' | 'cheer' | 'room'

export type ChatMessage = {
  id: string
  mine: boolean
  kind: MessageKind
  body: string
  /** ISO 时间 */
  at: string
}

type Row = { id: string; fromId: string; kind: string; body: string; createdAt: Date }

const toMessage = (userId: string) => (row: Row): ChatMessage => ({
  id: row.id,
  mine: row.fromId === userId,
  kind: row.kind === 'cheer' || row.kind === 'room' ? row.kind : 'text',
  body: row.body,
  at: row.createdAt.toISOString(),
})

const between = (a: string, b: string) => ({ OR: [{ fromId: a, toId: b }, { fromId: b, toId: a }] })

/** 把要发的内容收拾干净；不合规矩的返回 null。 */
export function cleanMessage(kind: MessageKind, body: string): string | null {
  if (kind === 'cheer') return ''
  if (kind === 'room') return /^\d{4}$/.test(body) ? body : null
  // 去掉控制字符，多个空行并成一个
  const text = body.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n').trim()
  if (!text || [...text].length > MESSAGE_MAX) return null
  return text
}

/** 和这位好友的消息（最近 200 条，旧的在前）。给了 after 就只要那之后的。顺手把对方发来的标成已读。 */
export async function listMessages(userId: string, friendId: string, after?: Date): Promise<ChatMessage[]> {
  const select = { id: true, fromId: true, kind: true, body: true, createdAt: true }
  const rows = after
    ? await prisma.friendMessage.findMany({ where: { ...between(userId, friendId), createdAt: { gt: after } }, orderBy: { createdAt: 'asc' }, take: KEEP, select })
    : (await prisma.friendMessage.findMany({ where: between(userId, friendId), orderBy: { createdAt: 'desc' }, take: KEEP, select })).reverse()
  if (rows.some((row) => row.fromId === friendId)) {
    await prisma.friendMessage.updateMany({ where: { fromId: friendId, toId: userId, readAt: null }, data: { readAt: new Date() } })
  }
  return rows.map(toMessage(userId))
}

export type SendResult =
  | { ok: true; message: ChatMessage }
  | { ok: false; code: 'NOT_FRIENDS' | 'BAD_MESSAGE' | 'TOO_FAST' }

export async function sendMessage(userId: string, friendId: string, kind: MessageKind, body: string): Promise<SendResult> {
  const clean = cleanMessage(kind, body)
  if (clean === null) return { ok: false, code: 'BAD_MESSAGE' }
  if (!await isFriend(userId, friendId)) return { ok: false, code: 'NOT_FRIENDS' }
  const recent = await prisma.friendMessage.count({ where: { fromId: userId, createdAt: { gt: new Date(Date.now() - 60_000) } } })
  if (recent >= MESSAGES_PER_MINUTE) return { ok: false, code: 'TOO_FAST' }
  const row = await prisma.friendMessage.create({
    data: { fromId: userId, toId: friendId, kind, body: clean },
    select: { id: true, fromId: true, kind: true, body: true, createdAt: true },
  })
  return { ok: true, message: toMessage(userId)(row) }
}

/** 每位好友各有几条没读的。 */
export async function unreadByFriend(userId: string): Promise<Map<string, number>> {
  const rows = await prisma.friendMessage.groupBy({ by: ['fromId'], where: { toId: userId, readAt: null }, _count: { _all: true } })
  return new Map(rows.map((row) => [row.fromId, row._count._all]))
}

/** 一共几条没读的（导航上的小红点）。只算现在还是好友的人发来的。 */
export async function unreadTotal(userId: string): Promise<number> {
  const [counts, links] = await Promise.all([
    unreadByFriend(userId),
    prisma.friendship.findMany({ where: { OR: [{ userAId: userId }, { userBId: userId }] }, select: { userAId: true, userBId: true } }),
  ])
  const friends = new Set(links.map((link) => (link.userAId === userId ? link.userBId : link.userAId)))
  let total = 0
  for (const [friendId, count] of counts) if (friends.has(friendId)) total += count
  return total
}

/** 每位好友最近的一条消息（好友列表上的预览）。 */
export async function lastMessageByFriend(userId: string, friendIds: string[]): Promise<Map<string, ChatMessage>> {
  const out = new Map<string, ChatMessage>()
  await Promise.all(friendIds.map(async (friendId) => {
    const row = await prisma.friendMessage.findFirst({
      where: between(userId, friendId), orderBy: { createdAt: 'desc' },
      select: { id: true, fromId: true, kind: true, body: true, createdAt: true },
    })
    if (row) out.set(friendId, toMessage(userId)(row))
  }))
  return out
}
