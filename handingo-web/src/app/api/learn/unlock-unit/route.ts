import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSessionUser } from '@/lib/auth/session'
import { chooseUnit } from '@/lib/curriculum/service'
import { logger } from '@/lib/logger'

const Input = z.object({ unitId: z.string().min(1).max(200) })

/** 用一个开放名额打开一个锁着的单元。 */
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const parsed = Input.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })
  try {
    const result = await chooseUnit(user.id, parsed.data.unitId)
    if (result === 'OK') return NextResponse.json({ ok: true })
    return NextResponse.json({ error: result }, { status: result === 'NOT_FOUND' ? 404 : 409 })
  } catch (err) {
    logger.error({ err }, 'unlock-unit: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
