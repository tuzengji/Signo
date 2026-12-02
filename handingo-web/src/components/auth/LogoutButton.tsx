'use client'

import { useState } from 'react'
import { appFetch, withBasePath } from '@/lib/basePath'
import { Button } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'

/* 退出登录：先退出手语分社统一通行证，再清掉手语多邻国自己的登录态。
 * 只清手语多邻国的那一半没有用，通行证还在的话回到登录页就又进来了。
 * 没有脚本时表单照常提交，至少清掉手语多邻国这一半。 */
export function LogoutButton() {
  const [busy, setBusy] = useState(false)

  async function logout(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    const json = { 'Content-Type': 'application/json', Accept: 'application/json' }
    try {
      await (await fetch('/auth/api/session', { credentials: 'same-origin' })).text()
      await (await fetch('/auth/api/logout', { method: 'POST', credentials: 'same-origin', headers: json, body: JSON.stringify({ allDevices: false }) })).text()
    } catch { /* 通行证连不上也继续退出手语多邻国 */ }
    try {
      await (await appFetch('/api/auth/logout', { method: 'POST', headers: { Accept: 'application/json' } })).text()
    } catch { /* 下面整页跳转，登录页会重新核对 */ }
    window.location.assign(withBasePath('/login'))
  }

  return (
    <form action={withBasePath('/api/auth/logout')} method="post" onSubmit={logout}>
      <Button type="submit" variant="danger" className="btn--block" disabled={busy} data-testid="logout">
        <Riso name="logout" size={18} plain /> {busy ? '正在退出…' : '退出登录'}
      </Button>
    </form>
  )
}
