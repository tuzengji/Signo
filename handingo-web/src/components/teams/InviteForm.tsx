'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { errorText } from '@/lib/errorText'

export function InviteForm({ teamId }: { teamId: string }) {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setOk(null)
    setBusy(true)
    try {
      const res = await appFetch(`/api/teams/${teamId}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendCode: code.trim().toUpperCase() }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || !j.ok) {
        setErr(errorText(j.error, '邀请失败，请稍后再试'))
        return
      }
      setOk(`已向 ${j.invite.inviteeNickname} 发送邀请`)
      setCode('')
      router.refresh()
    } catch {
      setErr('邀请失败，请检查网络后重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 12 }}>
      <div className="inline-form">
        <input
          className="input input--code"
          placeholder="好友的好友码"
          aria-label="好友的好友码"
          value={code}
          maxLength={12}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <Button type="submit" size="md" disabled={busy || !code.trim()}>
          {busy ? '邀请中' : '邀请'}
        </Button>
      </div>
      {err && <p role="alert" className="notice notice--bad">{err}</p>}
      {ok && <p role="status" className="notice notice--good">{ok}</p>}
    </form>
  )
}
