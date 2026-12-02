import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { getInviteStatus } from '@/lib/pk/service'

export async function GET(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const inviteId = new URL(req.url).searchParams.get('inviteId')
  if (!inviteId) return NextResponse.json({ error: 'missing inviteId' }, { status: 400 })
  const result = await getInviteStatus(user.id, inviteId)
  if (!result.ok) return NextResponse.json({ error: result.code }, { status: result.code === 'NOT_FOUND' ? 404 : 403 })
  return NextResponse.json({ status: result.status, matchId: result.matchId }, { headers: { 'Cache-Control': 'no-store' } })
}
