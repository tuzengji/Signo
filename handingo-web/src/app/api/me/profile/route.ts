import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { logger } from '@/lib/logger'
import { ProfileInput } from '@/lib/profile/profile.schema'
import { updateMyProfile } from '@/lib/profile/service'

/** 改自己的昵称、个人签名、头像。 */
export async function PATCH(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const parsed = ProfileInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })
  try {
    return NextResponse.json({ profile: await updateMyProfile(user.id, parsed.data) })
  } catch (err) {
    logger.error({ err }, 'profile.update: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
