'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { errorText } from '@/lib/errorText'

type Props = { inviteId: string }

export function RespondInviteButtons({ inviteId }: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null)
  const [err, setErr] = useState<string | null>(null)

  async function respond(accept: boolean) {
    setErr(null)
    setBusy(accept ? 'accept' : 'decline')
    try {
      const res = await appFetch('/api/teams/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteId, accept }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || !j.ok) {
        setErr(errorText(j.error, '操作失败，请稍后再试'))
        return
      }
      router.refresh()
    } catch {
      setErr('操作失败，请检查网络后重试')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="btn-row">
        <Button size="sm" disabled={busy !== null} onClick={() => respond(true)}>
          {busy === 'accept' ? '加入中' : '加入'}
        </Button>
        <Button size="sm" variant="ink" disabled={busy !== null} onClick={() => respond(false)}>
          {busy === 'decline' ? '…' : '婉拒'}
        </Button>
      </div>
      {err && <p role="alert" className="small" style={{ color: 'var(--color-heart-deep)' }}>{err}</p>}
    </div>
  )
}
