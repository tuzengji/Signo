import { cookies } from 'next/headers'
import { cache } from 'react'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { signSession, verifySession } from './jwt'
import { currentPassportKey } from './passport'
import type { SessionUser } from './types'
import { avatarKey } from '@/lib/profile/avatars'
import { levelForXp } from '@/lib/progress/level'
import { transaction } from '@/lib/transaction'

export const SESSION_COOKIE = 'handingo_session'

/** 当前登录的人。同一次页面渲染里（布局、页面各问一遍）只查一次库。 */
export const getSessionUser = cache(readSessionUser)

async function readSessionUser(): Promise<SessionUser | null> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (!token) return null
  const payload = await verifySession(token)
  if (!payload) return null
  // 通行证退出或换了账号以后，原来的手语多邻国登录态跟着失效
  if (payload.pk !== await currentPassportKey()) return null
  const u = await prisma.user.findUnique({ where: { id: payload.uid } })
  if (!u) return null
  // 等级跟着累计 XP 走：攒够了就升一级，并把库里的值改过来（别人在名单里看到的是库里的值）
  const level = levelForXp(u.totalXp)
  if (level !== u.tier) void transaction((db) => db.user.updateMany({ where: { id: u.id }, data: { tier: level } })).catch(() => {})
  return {
    id: u.id,
    username: u.username,
    nickname: u.nickname,
    friendCode: u.friendCode,
    tier: level,
    avatar: avatarKey(u.avatarSeed),
    role: u.role === 'admin' ? 'admin' : 'user',
  }
}

/** 登录成功的应答：写入手语多邻国的登录态，并和这次通行证会话绑在一起。 */
export async function sessionResponse(req: Request, user: SessionUser, passportKey: string): Promise<NextResponse> {
  const token = await signSession({ uid: user.id, pk: passportKey })
  const res = NextResponse.json({ id: user.id, nickname: user.nickname })
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    // 经 HTTPS 访问时只在加密连接上发送；本机开发走 HTTP，保持原样
    secure: req.headers.get('x-forwarded-proto') === 'https',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
  return res
}
