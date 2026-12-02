import { NextResponse } from 'next/server'
import { SESSION_COOKIE } from '@/lib/auth/session'
import { withBasePath } from '@/lib/basePath'

export async function POST(req: Request) {
  const res = new NextResponse(null, { status: 303, headers: { Location: withBasePath('/login') } })
  res.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  return res
}
