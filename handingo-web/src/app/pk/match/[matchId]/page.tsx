'use client'

import { appFetch, withBasePath } from '@/lib/basePath'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { QuizStatus } from '@/components/learn/QuizChrome'
import { DuelChoice, DuelHud } from '@/components/pk/DuelChoice'
import { CompletionDuel } from '@/components/pk/CompletionDuel'
import { difficultyFromConfig } from '@/lib/pk/difficulty'
import { PK_BANK } from '@/lib/pk/types'
import { feel } from '@/lib/feel'

/** 服务器发来的、只属于自己的对局状态：两人同时开始，各做各的题，最后比分数。 */
type MatchState = {
  seq: number
  phase: 'countdown' | 'in-progress' | 'finished'
  total: number
  scores: Record<string, number>
  answered: Record<string, number>
  questionIndex: number
  currentQuestion: { signId: number; choices: string[]; videoUrl?: string; untimed?: boolean } | null
  preloadSignId: number | null
  graceRemainingMs: number | null
  countdownRemainingMs: number
  endReason?: 'finished' | 'quit-a' | 'quit-b' | 'timeout' | 'interrupted'
  winnerId?: string | null
  selfXp?: number
  settled?: boolean
}

type Meta = {
  matchId: string; theme: string; mode: string; modeConfig: string
  aId: string; bId: string; selfId: string
}

/** 把服务器给的「还剩多少毫秒」换成本机时钟上的时刻，之后的倒数不依赖两边时钟一致。 */
type Clock = { countdownEnd: number; graceEnd: number | null }

export default function PkMatchPage() {
  const { matchId } = useParams<{ matchId: string }>()
  const router = useRouter()
  const [meta, setMeta] = useState<Meta | null>(null)
  const [state, setState] = useState<MatchState | null>(null)
  const [clock, setClock] = useState<Clock>({ countdownEnd: 0, graceEnd: null })
  const [now, setNow] = useState(0)
  const [pending, setPending] = useState<number | null>(null)
  const [gain, setGain] = useState<{ key: number; delta: number } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [oppNick, setOppNick] = useState<string | null>(null)
  const submittingRef = useRef(false)
  const seqRef = useRef(-1)
  const [actionError, setActionError] = useState<string | null>(null)
  const [settlementError, setSettlementError] = useState(false)

  /** 收下一份状态。答题应答和推送走两条连接，晚到的旧状态直接丢掉。 */
  const accept = useCallback((next: MatchState) => {
    if (next.seq < seqRef.current) return
    seqRef.current = next.seq
    const at = Date.now()
    setNow(at)
    setClock({ countdownEnd: at + next.countdownRemainingMs, graceEnd: next.graceRemainingMs === null ? null : at + next.graceRemainingMs })
    setState((prev) => ({ ...next, selfXp: next.selfXp ?? prev?.selfXp, settled: next.settled ?? prev?.settled }))
  }, [])

  useEffect(() => {
    let cancel = false
    appFetch(`/api/pk/match/${matchId}/state`)
      .then((r) => r.ok ? r.json() : Promise.reject(new Error(String(r.status))))
      .then((data: { meta: Meta; state: MatchState }) => {
        if (cancel) return
        setMeta(data.meta)
        accept(data.state)
      })
      .catch(() => { if (!cancel) setErr('对局加载失败') })
    return () => { cancel = true }
  }, [matchId, accept])

  // 服务器推送：对手的进度、开局、收局
  const live = !!meta && state?.phase !== 'finished'
  useEffect(() => {
    if (!live) return
    const es = new EventSource(withBasePath(`/api/pk/match/${matchId}/events`))
    es.addEventListener('state', (e) => {
      try { accept(JSON.parse((e as MessageEvent).data) as MatchState) } catch {}
    })
    es.onerror = () => { /* 断了会自动重连，重连后先收到一份完整状态 */ }
    return () => es.close()
  }, [live, matchId, accept])

  // 倒计时，以及有人先答完后的收局读秒：每 200 毫秒走一下本机的钟
  const ticking = state?.phase === 'countdown' || (state?.phase === 'in-progress' && clock.graceEnd !== null)
  useEffect(() => {
    if (!ticking) return
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [ticking])

  // 提前取好下一题的图，翻题时不占答题时间
  const preload = state?.preloadSignId
  useEffect(() => {
    if (preload) new window.Image().src = withBasePath(`/api/signs/image/${preload}`)
  }, [preload])

  // 收局的推送可能比奖励入账早到
  useEffect(() => {
    if (state?.phase !== 'finished' || state.settled) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let attempts = 0
    async function syncReward() {
      try {
        const response = await appFetch(`/api/pk/match/${matchId}/state`, { cache: 'no-store' })
        if (!response.ok) throw new Error('state unavailable')
        const data = await response.json() as { state: MatchState }
        if (cancelled) return
        if (data.state.settled) { setState(data.state); return }
      } catch { if (cancelled) return }
      if (++attempts < 8) timer = setTimeout(syncReward, 1000)
      else setSettlementError(true)
    }
    void syncReward()
    return () => { cancelled = true; if (timer) clearTimeout(timer) }
  }, [matchId, state?.phase, state?.settled])

  useEffect(() => {
    if (!meta) return
    const oppId = meta.selfId === meta.aId ? meta.bId : meta.aId
    appFetch(`/api/pk/who?userId=${oppId}`).then(async (r) => {
      if (r.ok) {
        const j = await r.json()
        if (j?.nickname) setOppNick(j.nickname)
      }
    }).catch(() => {})
  }, [meta])

  if (err) {
    return (
      <QuizStatus>
        <p className="notice notice--bad">{err}</p>
        <Button onClick={() => router.push('/pk')}>回到知识竞赛</Button>
      </QuizStatus>
    )
  }
  if (!meta || !state) {
    return <QuizStatus loading>对局准备中…</QuizStatus>
  }

  const oppId = meta.selfId === meta.aId ? meta.bId : meta.aId
  const hud = (
    <DuelHud selfName="你" oppName={oppNick ?? '对手'} total={state.total} gain={gain}
      selfScore={state.scores[meta.selfId] ?? 0} oppScore={state.scores[oppId] ?? 0}
      selfAnswered={state.answered[meta.selfId] ?? 0} oppAnswered={state.answered[oppId] ?? 0} />
  )
  const graceSeconds = clock.graceEnd === null ? null : Math.ceil(Math.max(0, clock.graceEnd - now) / 1000)
  const config = (() => { try { return JSON.parse(meta.modeConfig) as { room?: string } } catch { return {} } })()
  const matchLabel = [meta.theme !== PK_BANK && meta.theme, difficultyFromConfig(meta.modeConfig)?.label].filter(Boolean).join(' · ')

  if (state.phase === 'finished') {
    const roomCode = /^\d{4}$/.test(config.room ?? '') ? config.room : undefined
    return (
      <QuizStatus>
        <CompletionDuel
          reason={(state.endReason ?? 'finished')}
          selfId={meta.selfId}
          aId={meta.aId}
          bId={meta.bId}
          scores={state.scores}
          winnerId={state.winnerId ?? null}
          selfXp={state.selfXp}
          settlementError={settlementError}
          onAgain={roomCode && state.endReason !== 'interrupted' ? () => router.push(`/pk/room/${roomCode}`) : undefined}
          onBack={() => router.push('/pk')}
        />
      </QuizStatus>
    )
  }

  if (state.phase === 'countdown') {
    const sec = Math.ceil(Math.max(0, clock.countdownEnd - now) / 1000)
    return (
      <QuizStatus>
        <div className="countdown" data-testid="duel-countdown">
          <p className="tag tag--leaf">{matchLabel}</p>
          <div className="countdown-number" key={sec}>
            {sec > 0 ? <span className="num">{sec}</span> : '开始'}
          </div>
          <p className="muted countdown-opp">{oppNick ? <>对手：{oppNick}</> : ' '}</p>
        </div>
      </QuizStatus>
    )
  }

  async function quit() {
    try {
      const response = await appFetch(`/api/pk/match/${matchId}/quit`, { method: 'POST' })
      if (!response.ok) throw new Error('quit failed')
    } catch { setActionError('退出未成功，请重试。') }
  }

  // 自己答完了，对手还在答
  const q = state.currentQuestion
  if (!q) {
    return (
      <div className="quiz quiz-screen duel">
        {hud}
        <div className="quiz-status" role="status" data-testid="duel-waiting">
          <h2 className="status-title">你答完了，等对手</h2>
          {graceSeconds !== null && <p className="duel-grace num">{graceSeconds}</p>}
        </div>
        {actionError && <p role="alert" className="notice notice--bad">{actionError}</p>}
      </div>
    )
  }

  async function pick(i: number) {
    if (submittingRef.current || !state) return
    submittingRef.current = true
    setPending(i)
    setActionError(null)
    try {
      const res = await appFetch(`/api/pk/match/${matchId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qIndex: state.questionIndex, choice: i }),
      })
      const data = await res.json().catch(() => ({})) as { state?: MatchState; delta?: number; error?: string }
      if (res.ok && data.state) {
        setGain({ key: state.questionIndex, delta: data.delta ?? 0 })
        if ((data.delta ?? 0) > 0) feel.correct(1)
        else feel.wrong()
        accept(data.state)
      }
      // 题号对不上、对局已结束：以服务器为准，重新取一次状态
      else if (res.status === 409 || res.status === 410) {
        const fresh = await appFetch(`/api/pk/match/${matchId}/state`, { cache: 'no-store' })
        if (fresh.ok) accept((await fresh.json() as { state: MatchState }).state)
      } else setActionError('答案未提交，请再选一次。')
    } catch {
      setActionError('连接中断，请再选一次。')
    } finally {
      setPending(null)
      submittingRef.current = false
    }
  }

  return (
    <div className="quiz quiz-screen duel">
      {hud}
      {graceSeconds !== null && <p className="duel-grace-note" role="status" data-testid="duel-grace">对手已答完，还剩 <span className="num">{graceSeconds}</span> 秒</p>}
      <DuelChoice
        signId={q.signId}
        videoUrl={q.videoUrl}
        untimed={q.untimed}
        choices={q.choices}
        questionIndex={state.questionIndex}
        pending={pending}
        onPick={pick}
      />
      {actionError && <p role="alert" className="notice notice--bad">{actionError}</p>}
      <button type="button" onClick={quit} className="text-link duel-quit">弃权</button>
    </div>
  )
}
