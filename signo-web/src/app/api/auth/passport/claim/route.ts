import { NextResponse } from 'next/server'
import { z } from 'zod'
import { PassportUnavailable, readPassport } from '@/lib/auth/passport'
import { claimLegacyUser } from '@/lib/auth/service'
import { sessionResponse } from '@/lib/auth/session'
import { logger } from '@/lib/logger'

const ClaimInput = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(72),
})

// 同一个通行证十分钟内最多试错 5 次，防止拿它去猜别人的旧密码
const WINDOW_MS = 10 * 60 * 1000
const MAX_FAILURES = 5
const failures = new Map<string, number[]>()

function recentFailures(passportId: string, now: number): number[] {
  const recent = (failures.get(passportId) ?? []).filter((at) => now - at < WINDOW_MS)
  if (recent.length) failures.set(passportId, recent)
  else failures.delete(passportId)
  return recent
}

/* 把接入通行证之前注册的旧账号接到当前登录的通行证上。 */
export async function POST(req: Request) {
  const parsed = ClaimInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })
  try {
    const passport = await readPassport()
    if (!passport) return NextResponse.json({ error: 'passport required' }, { status: 401 })

    const now = Date.now()
    const recent = recentFailures(passport.id, now)
    if (recent.length >= MAX_FAILURES) return NextResponse.json({ error: 'too many attempts' }, { status: 429 })

    const result = await claimLegacyUser(passport.id, parsed.data.username, parsed.data.password)
    if (!result.ok) {
      if (result.code === 'INVALID_CREDENTIALS') {
        failures.set(passport.id, [...recent, now])
        return NextResponse.json({ error: 'invalid credentials' }, { status: 401 })
      }
      return NextResponse.json({ error: result.code === 'ALREADY_LINKED' ? 'already linked' : 'passport in use' }, { status: 409 })
    }
    failures.delete(passport.id)
    return await sessionResponse(req, result.user, passport.key)
  } catch (err) {
    if (err instanceof PassportUnavailable) {
      logger.warn({ err }, 'passport: service unavailable')
      return NextResponse.json({ error: 'passport unavailable' }, { status: 503 })
    }
    logger.error({ err }, 'passport: claim failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
