'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Mascot } from '@/components/forest/Mascot'
import { Scribble } from '@/components/ui/Riso'
import type { RegisterInput } from '@/lib/auth/auth.schema'

/** 和服务器同一套规则，先在本地说清楚哪里不对 */
function check(form: RegisterInput): string {
  if (form.username.length < 3 || form.username.length > 20) return '用户名需要 3 到 20 位'
  if (!/^[a-zA-Z0-9_]+$/.test(form.username)) return '用户名只能用字母、数字和下划线'
  if (form.nickname.length < 1) return '请填写昵称'
  if (form.nickname.length > 20) return '昵称最多 20 个字'
  if (form.password.length < 6) return '密码至少 6 位'
  if (form.password.length > 72) return '密码最多 72 位'
  return ''
}

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState<RegisterInput>({ username: '', password: '', nickname: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    const problem = check(form)
    if (problem) { setErr(problem); return }
    setErr('')
    setBusy(true)
    try {
      const res = await appFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        setErr(j.error === 'username taken' ? '这个名字已有人用了'
          : j.error === 'bad input' ? '填写的内容不符合要求，请检查后再试'
          : '注册失败，请稍后再试')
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
        <Mascot name="ant" className="h-28 w-28 bob" title="小蚂蚁欢迎你" />
        <h1 className="page-title">走进森林<Scribble draw /></h1>
        <p className="page-lead">一只小蚂蚁探出触角，用沉默的方式打招呼。</p>
      </header>

      <form onSubmit={submit} className="stack rise-2" noValidate>
        <label className="field">
          <span className="field-label">你想在林子里叫什么</span>
          <input
            className="input"
            placeholder="用户名（字母 / 数字 / 下划线）"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
          />
        </label>
        <label className="field">
          <span className="field-label">同伴们会看到的昵称</span>
          <input
            className="input"
            placeholder="昵称"
            value={form.nickname}
            onChange={(e) => setForm({ ...form, nickname: e.target.value })}
            maxLength={20}
          />
        </label>
        <label className="field">
          <span className="field-label">一把只有你知道的钥匙</span>
          <input
            type="password"
            className="input"
            placeholder="密码，至少 6 位"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            autoComplete="new-password"
            maxLength={72}
          />
        </label>

        {err && <p role="alert" className="notice notice--bad">{err}</p>}

        <Button type="submit" className="btn--block" size="lg" disabled={busy} data-testid="register-submit">
          {busy ? '正在为你开辟一条小径…' : '进入森林'}
        </Button>
      </form>

      <p className="auth-switch rise-3">
        这已经是我的森林？<Link href="/login" className="text-link">回去继续</Link>
      </p>
    </div>
  )
}
