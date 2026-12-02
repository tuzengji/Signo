'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { errorText } from '@/lib/errorText'

export function CreateTeamForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setBusy(true)
    try {
      const res = await appFetch('/api/teams/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || !j.ok) {
        setErr(errorText(j.error, '创建失败，请稍后再试'))
        return
      }
      router.push(`/teams/${j.team.id}`)
      router.refresh()
    } catch {
      setErr('创建失败，请检查网络后重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <label className="field">
        <span className="field-label">队名</span>
        <input
          className="input"
          placeholder="取一个林间的名字"
          value={name}
          maxLength={20}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </label>
      {err && <p role="alert" className="notice notice--bad">{err}</p>}
      <Button type="submit" size="lg" className="btn--block" disabled={busy || !name.trim()}>
        {busy ? '创建中…' : '创建队伍'}
      </Button>
    </form>
  )
}
