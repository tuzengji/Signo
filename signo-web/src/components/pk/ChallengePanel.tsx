'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { DifficultyPicker } from './DifficultyPicker'
import { pkDifficulty, type PkDifficulty } from '@/lib/pk/difficulty'

type Friend = { id: string; nickname: string; friendCode: string; tier: number }

const THEMES = ['综合日常', '常用语', '数字', '身体'] as const
const MODES = [
  { key: 'casual', label: '慢慢想', desc: '不计时 · 答对+1 / 答错-1' },
  { key: 'timed',  label: '限时', desc: '总时长内尽量答 · +1/-1' },
  { key: 'hell',   label: '闪电挑战', desc: '每题 5 秒 · 前 3 秒答对 +10，之后答对 +5 · 答错不扣分' },
] as const
const TIMED_OPTIONS = [30, 60, 90] as const

export function ChallengePanel({ friends }: { friends: Friend[] }) {
  const router = useRouter()
  const [theme, setTheme] = useState<typeof THEMES[number]>('综合日常')
  const [difficulty, setDifficulty] = useState<PkDifficulty>('seedling')
  const [mode, setMode] = useState<typeof MODES[number]['key']>('casual')
  const [timedSec, setTimedSec] = useState<typeof TIMED_OPTIONS[number]>(60)
  const [friendCode, setFriendCode] = useState<string>(friends[0]?.friendCode ?? '')
  const [pending, setPending] = useState<{ inviteId: string; expiresAt: string } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const cancelRef = useRef(false)
  useEffect(() => () => { cancelRef.current = true }, [])

  if (friends.length === 0) {
    return (
      <p className="empty">
        还没有林友。先去 <Link href="/friends" className="text-link">加林友</Link>，回来才能开战。
      </p>
    )
  }

  async function send() {
    if (!friendCode || busy) return
    cancelRef.current = false
    setErr(null); setBusy(true)
    const modeConfig = mode === 'timed' ? { mode, totalSec: timedSec } : { mode }
    try {
      const res = await appFetch('/api/pk/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendCode, theme, difficulty, mode, modeConfig }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErr(data?.error === 'PENDING_EXISTS' ? '已有一个等待中的邀请' :
               data?.error === 'NOT_FRIEND' ? '不是林友' :
               data?.error === 'NOT_FOUND' ? '林友不存在' : '发起失败')
        return
      }
      setPending({ inviteId: data.inviteId, expiresAt: data.expiresAt })
      // Poll until accepted (matchId returned via inbox watch on the inviter side
      // is not shown — we instead poll the invite status.)
      const start = Date.now()
      while (Date.now() - start < 65_000) {
        if (cancelRef.current) return
        await new Promise((r) => setTimeout(r, 2000))
        if (cancelRef.current) return
        const s = await appFetch(`/api/pk/invite/status?inviteId=${data.inviteId}`)
        if (s.ok) {
          const sd = await s.json()
          if (sd.status === 'accepted' && sd.matchId) {
            router.push(`/pk/match/${sd.matchId}`)
            return
          }
          if (sd.status === 'declined' || sd.status === 'timeout' || sd.status === 'cancelled') {
            setErr(
              sd.status === 'declined'
                ? '对方拒绝了挑战'
                : sd.status === 'cancelled'
                  ? '邀请已取消'
                  : '邀请超时',
            )
            setPending(null)
            return
          }
        }
      }
      setErr('邀请超时')
      setPending(null)
    } catch {
      setPending(null)
      setErr('连接中断，请重新发起挑战。')
    } finally {
      setBusy(false)
    }
  }

  async function cancelPending() {
    if (!pending) return
    cancelRef.current = true
    const inviteId = pending.inviteId
    setPending(null)
    setErr(null)
    await appFetch('/api/pk/invite/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteId }),
    }).catch(() => {})
  }

  if (pending) {
    return (
      <div className="card card--plate card--loose waiting" style={{ '--plate': 'var(--color-butter)' } as React.CSSProperties} role="status">
        <span className="loader" aria-hidden><Riso name="leaf" size={40} /></span>
        <p className="status-title" style={{ fontSize: 20 }}>等待对方接受…</p>
        <p className="tag tag--leaf">{theme} · {pkDifficulty(difficulty).label} · 15 题</p>
        <p className="small muted">最长 60 秒，超时会自动取消</p>
        <Button variant="ink" size="md" onClick={cancelPending}>
          取消等待
        </Button>
      </div>
    )
  }

  return (
    <div className="stack">
      <DifficultyPicker value={difficulty} onChange={setDifficulty} />
      <fieldset className="fieldset">
        <legend className="legend">主题</legend>
        <div className="word-links-list">
          {THEMES.map((t) => (
            <Chip key={t} active={theme === t} onClick={() => setTheme(t)} testid={`pk-theme-${t}`}>
              {t}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset className="fieldset">
        <legend className="legend">规则</legend>
        <div className="options">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={mode === m.key}
              data-testid={`pk-mode-${m.key}`}
              onClick={() => setMode(m.key)}
              className="option"
            >
              <span className="option-title">{m.label}</span>
              <span className="option-note">{m.desc}</span>
            </button>
          ))}
        </div>
        {mode === 'timed' && (
          <div className="word-links-list" style={{ marginTop: 14 }}>
            {TIMED_OPTIONS.map((s) => (
              <Chip key={s} active={timedSec === s} onClick={() => setTimedSec(s)}>
                <span className="num">{s}</span>s
              </Chip>
            ))}
          </div>
        )}
      </fieldset>
      <label className="field">
        <span className="legend">对手</span>
        <select
          value={friendCode}
          onChange={(e) => setFriendCode(e.target.value)}
          className="select"
          data-testid="pk-friend-select"
        >
          {friends.map((f) => (
            <option key={f.id} value={f.friendCode}>{f.nickname} · {f.friendCode}</option>
          ))}
        </select>
      </label>
      {err && <p role="alert" className="notice notice--bad">{err}</p>}
      <Button onClick={send} disabled={busy} size="lg" className="btn--block" data-testid="pk-send-invite">
        {busy ? '发送中...' : '发起挑战'}
      </Button>
    </div>
  )
}

function Chip({
  children, active, onClick, testid,
}: { children: React.ReactNode; active: boolean; onClick: () => void; testid?: string }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} data-testid={testid} className="chip">
      {children}
    </button>
  )
}
