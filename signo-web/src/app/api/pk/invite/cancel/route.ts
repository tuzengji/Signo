import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSessionUser } from '@/lib/auth/session'
import { cancelInvite } from '@/lib/pk/service'
import { logger } from '@/lib/logger'

const Input = z.object({ inviteId: z.string().min(1) })

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const parsed = Input.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })

  try {
    const result = await cancelInvite({ userId: user.id, inviteId: parsed.data.inviteId })
    if (!result.ok) {
      const status =
        result.code === 'NOT_FOUND' ? 404 :
        result.code === 'NOT_INVITER' ? 403 : 409
      return NextResponse.json({ error: result.code }, { status })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    logger.error({ err }, 'pk.invite.cancel: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
