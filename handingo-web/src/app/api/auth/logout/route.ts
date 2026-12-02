import { NextResponse } from 'next/server'
import { SESSION_COOKIE } from '@/lib/auth/session'
import { withBasePath } from '@/lib/basePath'

/* 清掉手语多林国的登录态。页面脚本调用时（Accept: application/json）只回 204；
 * 没有脚本、表单直接提交时跳回登录页。通行证那一半由页面去退出（见 LogoutButton）。 */
export async function POST(req: Request) {
  const scripted = req.headers.get('accept')?.includes('application/json')
  const res = scripted
    ? new NextResponse(null, { status: 204 })
    : new NextResponse(null, { status: 303, headers: { Location: withBasePath('/login') } })
  res.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  return res
}
