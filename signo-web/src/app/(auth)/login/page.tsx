'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Mascot } from '@/components/forest/Mascot'
import { Scribble } from '@/components/ui/Riso'
import type { LoginInput } from '@/lib/auth/auth.schema'

export default function LoginPage() {
  const router = useRouter()
  const [form, setForm] = useState<LoginInput>({ username: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!form.username || !form.password) { setErr('请填写用户名和密码'); return }
    setErr('')
    setBusy(true)
    try {
      const res = await appFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        setErr(j.error === 'invalid credentials' ? '名字或钥匙对不上'
          : j.error === 'bad input' ? '请填写用户名和密码'
          : '登录失败，请稍后再试')
        return
      }
      router.push('/')
      router.refresh()
    } catch {
      setErr('网络没有连上，请再试一次')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <header className="auth-head">
        <Mascot name="firefly" className="h-28 w-28 bob" title="萤火虫在等你" />
        <h1 className="page-title">归来啊<Scribble draw /></h1>
        <p className="page-lead">林间的那盏小灯还亮着。</p>
      </header>

      <form onSubmit={submit} className="stack rise-2" noValidate>
        <label className="field">
          <span className="field-label">你的林中名字</span>
          <input
            className="input"
            placeholder="用户名"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        </label>
        <label className="field">
          <span className="field-label">钥匙</span>
          <input
            type="password"
            className="input"
            placeholder="密码"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            autoComplete="current-password"
          />
        </label>

        {err && <p role="alert" className="notice notice--bad">{err}</p>}

        <Button type="submit" className="btn--block" size="lg" disabled={busy}>
          {busy ? '为你拨开树叶…' : '点亮这盏灯'}
        </Button>
      </form>

      <p className="auth-switch rise-3">
        还没有林间小屋？<Link href="/register" className="text-link">先来盖一间</Link>
      </p>
    </div>
  )
}
