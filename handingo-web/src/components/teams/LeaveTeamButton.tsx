'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

type Props = {
  teamId: string
  /** owner 退出时 UI 语义略有不同 */
  isOwner: boolean
}

export function LeaveTeamButton({ teamId, isOwner }: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  async function leave() {
    if (busy) return
    setErr(null)
    setBusy(true)
    try {
      const response = await appFetch(`/api/teams/${teamId}/leave`, { method: 'POST' })
      if (!response.ok) {
        setErr('退出失败，请稍后重试')
        return
      }
      router.push('/teams')
      router.refresh()
    } catch {
      setErr('退出失败，请检查网络后重试')
    } finally {
      setBusy(false)
    }
  }

  if (!confirming) {
    return (
      <Button variant="danger" size="md" className="btn--block" onClick={() => setConfirming(true)}>
        {isOwner ? '移交并退出' : '退出队伍'}
      </Button>
    )
  }
  return (
    <div className="stack pop" style={{ gap: 12 }}>
      {err && <p role="alert" className="notice notice--bad">{err}</p>}
      <p className="text-center muted">
        {isOwner
          ? '你是队长，退出后将把队伍转给最早加入的成员。确定继续？'
          : '退出后需要队伍重新邀请才能回来。确定继续？'}
      </p>
      <div className="me-foot">
        <Button variant="ink" size="md" className="btn--block" onClick={() => setConfirming(false)} disabled={busy}>
          取消
        </Button>
        <Button variant="danger" size="md" className="btn--block" onClick={leave} disabled={busy}>
          {busy ? '退出中…' : '确定退出'}
        </Button>
      </div>
    </div>
  )
}
