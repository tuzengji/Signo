import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { createReview } from '@/lib/vocabulary/service'

export async function GET(req: Request) {
  const user = await getSessionUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const query = new URL(req.url).searchParams
  const signId = Number(query.get('signId'))
  const bundle = await createReview(user.id, { unitId: query.get('unitId') || undefined,
    mode: query.get('mode') || undefined, signId: Number.isSafeInteger(signId) && signId > 0 ? signId : undefined })
  return NextResponse.json(bundle)
}
