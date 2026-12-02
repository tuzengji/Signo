import { NextResponse } from 'next/server'
import { z } from 'zod'
import { PassportUnavailable, readPassport } from '@/lib/auth/passport'
import { createPassportUser, findPassportUser } from '@/lib/auth/service'
import { sessionResponse } from '@/lib/auth/session'
import { logger } from '@/lib/logger'

const Nickname = z.string().trim().min(1).max(20)

/* 用通行证登录手语多林国。
 * 已经有手语多林国进度的直接登录；第一次来的先回一个 needsProfile，带上昵称再请求一次就建档并登录。 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { nickname?: unknown } | null
  try {
    const passport = await readPassport()
    if (!passport) return NextResponse.json({ error: 'passport required' }, { status: 401 })

    let user = await findPassportUser(passport.id)
    if (!user) {
      if (body?.nickname === undefined) {
        return NextResponse.json({ needsProfile: true, phoneMasked: passport.phoneMasked })
      }
      const nickname = Nickname.safeParse(body.nickname)
      if (!nickname.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })
      user = await createPassportUser(passport.id, nickname.data)
    }
    return await sessionResponse(req, user, passport.key)
  } catch (err) {
    if (err instanceof PassportUnavailable) {
      logger.warn({ err }, 'passport: service unavailable')
      return NextResponse.json({ error: 'passport unavailable' }, { status: 503 })
    }
    logger.error({ err }, 'passport: login failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
