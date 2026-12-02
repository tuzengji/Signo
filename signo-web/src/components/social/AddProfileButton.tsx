'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { errorText } from '@/lib/errorText'

export function AddProfileButton({ friendCode }: { friendCode: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function add() {
    if (busy) return
    setBusy(true)
    setErr(null)
    try {
      const res = await appFetch('/api/friends/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: friendCode }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        setErr(errorText(j.error, '加不上，请稍后再试'))
        return
      }
      setDone(true)
      router.refresh()
    } catch {
      setErr('网络没有连上，请再试一次')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return <Button variant="ink" className="btn--block" disabled><Riso name="check" size={18} plain /> 已加为林友</Button>
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      <Button className="btn--block" onClick={add} disabled={busy}>
        {busy ? '添加中…' : '加为林友'}
      </Button>
      {err && <p role="alert" className="notice notice--bad">{err}</p>}
    </div>
  )
}
