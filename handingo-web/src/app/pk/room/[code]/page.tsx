'use client'

import { appFetch, withBasePath } from '@/lib/basePath'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { Button, buttonClass } from '@/components/ui/button'
import { Riso, Scribble } from '@/components/ui/Riso'
import { Mascot } from '@/components/forest/Mascot'
import { Avatar } from '@/components/ui/Avatar'
import { QuizStatus } from '@/components/learn/QuizChrome'
import { DifficultyPicker } from '@/components/pk/DifficultyPicker'
import { pkDifficulty, type PkDifficulty } from '@/lib/pk/difficulty'
import { CORRECT_POINTS, PK_THEMES, TOTAL_QUESTIONS, WRONG_POINTS, type PkTheme } from '@/lib/pk/types'

type Player = { id: string; nickname: string; tier: number; avatar: string }
type Room = {
  code: string
  theme: PkTheme
  difficulty: PkDifficulty
  host: Player
  guest: Player | null
  matchId: string | null
  present: string[]
}

const GONE: Record<string, string> = {
  NOT_FOUND: '没有这个房间，或者它已经关了。',
  FULL: '这个房间已经有两个人了。',
  closed: '房主关了房间。',
}

/** 联机对战的房间：两个人各自登录后进到这里，房主点开始，两边同时开局。 */
export default function PkRoomPage() {
  const { code } = useParams<{ code: string }>()
  const router = useRouter()
  const [room, setRoom] = useState<Room | null>(null)
  const [selfId, setSelfId] = useState('')
  const [gone, setGone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const leaving = useRef(false)

  // 进房间，然后听房间里的变化
  useEffect(() => {
    let cancelled = false
    let es: EventSource | null = null
    appFetch(`/api/pk/room/${code}`, { method: 'POST' }).then(async (res) => {
      if (cancelled) return
      if (res.status === 401) { router.push('/login'); return }
      const data = await res.json().catch(() => ({})) as { room?: Room; selfId?: string; error?: string }
      if (cancelled) return
      if (!res.ok || !data.room || !data.selfId) { setGone(GONE[data.error ?? ''] ?? '房间打不开，请稍后再试。'); return }
      setRoom(data.room); setSelfId(data.selfId)
      es = new EventSource(withBasePath(`/api/pk/room/${code}/events`))
      es.addEventListener('room', (e) => {
        try { setRoom(JSON.parse((e as MessageEvent).data) as Room) } catch {}
      })
      es.addEventListener('closed', () => {
        es?.close()
        if (!leaving.current) setGone(GONE.closed)
      })
    }).catch(() => { if (!cancelled) setGone('房间打不开，请检查网络后再试。') })
    return () => { cancelled = true; es?.close() }
  }, [code, router])

  // 开局了：两边一起去对局页
  const matchId = room?.matchId
  useEffect(() => {
    if (matchId) router.push(`/pk/match/${matchId}`)
  }, [matchId, router])

  if (gone) {
    return (
      <QuizStatus>
        <Mascot name="squirrel" className="h-24 w-24" />
        <h1 className="status-title" data-testid="room-gone">{gone}</h1>
        <Link href="/pk" className={buttonClass('primary')}>回到知识竞赛</Link>
      </QuizStatus>
    )
  }
  if (!room || !selfId) return <QuizStatus loading>正在进房间…</QuizStatus>
  if (room.matchId) return <QuizStatus loading>开局了…</QuizStatus>

  const isHost = room.host.id === selfId
  const guestHere = !!room.guest && room.present.includes(room.guest.id)

  async function configure(patch: { theme?: PkTheme; difficulty?: PkDifficulty }) {
    setRoom((prev) => prev ? { ...prev, ...patch } : prev)
    try {
      await appFetch(`/api/pk/room/${code}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) })
    } catch { /* 下一次推送会把设置改回服务器上的样子 */ }
  }

  async function start() {
    if (busy) return
    setBusy(true); setErr(null)
    try {
      const res = await appFetch(`/api/pk/room/${code}/start`, { method: 'POST' })
      const data = await res.json().catch(() => ({})) as { matchId?: string; error?: string }
      if (res.ok && data.matchId) { router.push(`/pk/match/${data.matchId}`); return }
      setErr(data.error === 'NO_OPPONENT' ? '对手还没回到房间。' : '没能开始，请再试一次。')
    } catch { setErr('没能开始，请检查网络后再试。') }
    setBusy(false)
  }

  async function leave() {
    leaving.current = true
    try { await appFetch(`/api/pk/room/${code}`, { method: 'DELETE' }) } catch {}
    router.push('/pk')
  }

  return (
    <div className="room stack-lg rise">
      <header className="room-head">
        <p className="field-label">房间号</p>
        <h1 className="room-code num" data-testid="room-code">{room.code}<Scribble draw /></h1>
      </header>

      <div className="room-players">
        <Seat player={room.host} tag="房主" self={isHost} />
        <span className="latin duel-vs">vs</span>
        {room.guest
          ? <Seat player={room.guest} self={!isHost} away={!guestHere} testid="room-guest" />
          : <div className="room-seat is-empty" data-testid="room-empty"><span className="loader" aria-hidden><Riso name="leaf" size={34} /></span><p className="room-name">等对手加入</p></div>}
      </div>

      {isHost ? (
        <div className="room-setup stack">
          <fieldset className="fieldset">
            <legend className="legend">主题</legend>
            <div className="btn-row" style={{ gap: 8 }}>
              {PK_THEMES.map((t) => (
                <button key={t} type="button" className="chip" aria-pressed={room.theme === t} onClick={() => configure({ theme: t })} data-testid={`room-theme-${t}`}>{t}</button>
              ))}
            </div>
          </fieldset>
          <DifficultyPicker value={room.difficulty} onChange={(difficulty) => configure({ difficulty })} />
        </div>
      ) : (
        <p className="tag tag--leaf room-tag" data-testid="room-settings">{room.theme} · {pkDifficulty(room.difficulty).label}</p>
      )}

      <div className="stack" style={{ gap: 12 }}>
        {err && <p role="alert" className="notice notice--bad">{err}</p>}
        {isHost
          ? <Button size="lg" className="btn--block" onClick={start} disabled={busy || !guestHere} data-testid="room-start">{busy ? '正在开局…' : '开始'}</Button>
          : <p className="room-wait" role="status" data-testid="room-wait">等房主开始</p>}
        <p className="room-rule"><span className="num">{TOTAL_QUESTIONS}</span> 题比总分：答对 <span className="num">+{CORRECT_POINTS}</span>，答错 <span className="num">−{WRONG_POINTS}</span>，答得越快加分越多，视频题不计时</p>
        <button type="button" onClick={leave} className="text-link room-leave" data-testid="room-leave">离开房间</button>
      </div>
    </div>
  )
}

function Seat({ player, tag, self, away, testid }: { player: Player; tag?: string; self?: boolean; away?: boolean; testid?: string }) {
  return (
    <div className={`room-seat${away ? ' is-away' : ''}`} data-testid={testid}>
      <Avatar avatar={player.avatar} className="h-16 w-16" />
      <p className="room-name">{player.nickname}{self && <span className="tag tag--butter ml-2">你</span>}</p>
      {(tag || away) && <p className="small muted">{away ? '还没回到房间' : tag}</p>}
    </div>
  )
}
