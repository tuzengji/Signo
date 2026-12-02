'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

/** 联机对战的入口：开一个房间，或者输入房间号进别人的房间。 */
export function RoomEntry() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState<'' | 'create' | 'join'>('')
  const [err, setErr] = useState<string | null>(null)

  async function create() {
    if (busy) return
    setBusy('create'); setErr(null)
    try {
      const res = await appFetch('/api/pk/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      if (res.status === 401) { router.push('/login'); return }
      const data = await res.json().catch(() => ({})) as { code?: string }
      if (!res.ok || !data.code) throw new Error('create failed')
      router.push(`/pk/room/${data.code}`)
    } catch {
      setErr('房间没开成，请再试一次。')
      setBusy('')
    }
  }

  function join(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!/^\d{4}$/.test(code)) { setErr('房间号是 4 位数字。'); return }
    setBusy('join'); setErr(null)
    router.push(`/pk/room/${code}`)
  }

  return (
    <div className="room-entry">
      <Button size="lg" className="btn--block" onClick={create} disabled={busy !== ''} data-testid="pk-room-create">
        {busy === 'create' ? '正在开房间…' : '创建房间'}
      </Button>
      <form onSubmit={join} className="room-join" noValidate>
        <input
          className="input num"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
          inputMode="numeric"
          autoComplete="off"
          placeholder="房间号"
          aria-label="房间号"
          data-testid="pk-room-code-input"
        />
        <Button type="submit" variant="ink" size="lg" disabled={busy !== ''} data-testid="pk-room-join">加入</Button>
      </form>
      {err && <p role="alert" className="notice notice--bad">{err}</p>}
    </div>
  )
}
