'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { errorText } from '@/lib/errorText'
import { pkDifficulty } from '@/lib/pk/difficulty'

type InboxItem = {
  id: string
  inviterId: string
  inviterNickname: string
  inviterFriendCode: string
  inviterTier: number
  theme: string
  mode: string
  modeConfig: string
  expiresAt: string
}

const MODE_LABEL: Record<string, string> = {
  casual: '慢慢想',
  timed: '限时',
  hell: '闪电挑战',
}

export function InviteInbox() {
  const router = useRouter()
  const [items, setItems] = useState<InboxItem[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancel = false
    const tick = async () => {
      try {
        const r = await appFetch('/api/pk/invite/inbox', { cache: 'no-store' })
        if (!r.ok) return
        const data = await r.json()
        if (!cancel) setItems(data.invites ?? [])
      } catch {}
    }
    tick()
    const id = setInterval(tick, 2500)
    return () => { cancel = true; clearInterval(id) }
  }, [])

  if (items.length === 0) return null

  async function respond(inviteId: string, accept: boolean) {
    setBusyId(inviteId); setErr(null)
    try {
      const res = await appFetch('/api/pk/invite/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteId, accept }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErr(errorText(data?.error, '响应失败，请稍后再试'))
        return
      }
      if (data.matchId) {
        router.push(`/pk/match/${data.matchId}`)
        return
      }
      // Decline path → just refresh local list.
      setItems((xs) => xs.filter((x) => x.id !== inviteId))
    } catch {
      setErr('连接中断，请重新处理邀请。')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="section pop">
      <h3 className="section-title">来自林友的挑战</h3>
      <ul className="list">
        {items.map((iv) => {
          const cfg = (() => { try { return JSON.parse(iv.modeConfig) } catch { return {} } })()
          const tail =
            iv.mode === 'timed' && cfg?.totalSec ? `${cfg.totalSec}s` : null
          return (
            <li
              key={iv.id}
              className="card card--tight card--plate invite-card"
              style={{ '--plate': 'var(--color-butter)' } as React.CSSProperties}
              data-testid={`invite-${iv.id}`}
            >
              <div className="grow min-w-0">
                <p className="row-title">{iv.inviterNickname}</p>
                <p className="row-note">
                  {iv.theme} · {pkDifficulty(cfg?.difficulty).label} · {MODE_LABEL[iv.mode] ?? iv.mode}{tail ? ' · ' + tail : ''}
                </p>
              </div>
              <div className="btn-row">
                <Button
                  size="sm"
                  onClick={() => respond(iv.id, true)}
                  disabled={busyId === iv.id}
                  data-testid="invite-accept"
                >
                  接受
                </Button>
                <Button
                  variant="ink"
                  size="sm"
                  onClick={() => respond(iv.id, false)}
                  disabled={busyId === iv.id}
                  data-testid="invite-decline"
                >
                  这次先不了
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      {err && <p role="alert" className="notice notice--bad">{err}</p>}
    </section>
  )
}
