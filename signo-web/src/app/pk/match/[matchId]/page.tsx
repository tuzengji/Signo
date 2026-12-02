'use client'

import { appFetch, withBasePath } from '@/lib/basePath'
import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DuelChoice, DuelHud } from '@/components/pk/DuelChoice'
import { CompletionDuel } from '@/components/pk/CompletionDuel'
import { difficultyFromConfig } from '@/lib/pk/difficulty'

type StateEvent = {
  type: 'state'
  phase: 'countdown' | 'in-progress' | 'finished'
  questionIndex: number
  scores: Record<string, number>
  countdownRemainingMs: number
  currentQuestion: { signId: number; choices: string[]; videoUrl?: string } | null
  questionDeadlineMs: number | null
  endReason?: 'finished' | 'quit-a' | 'quit-b' | 'timeout' | 'interrupted'
  winnerId?: string | null
  selfXp?: number
  settled?: boolean
  answeredUserIds?: string[]
}

type Meta = {
  matchId: string; theme: string; mode: string; modeConfig: string
  aId: string; bId: string; selfId: string
}

export default function PkMatchPage() {
  const { matchId } = useParams<{ matchId: string }>()
  const router = useRouter()
  const [meta, setMeta] = useState<Meta | null>(null)
  const [state, setState] = useState<StateEvent | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [oppNick, setOppNick] = useState<string>('对手')
  const submittingRef = useRef(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [settlementError, setSettlementError] = useState(false)

  useEffect(() => {
    let cancel = false
    appFetch(`/api/pk/match/${matchId}/state`)
      .then((r) => r.ok ? r.json() : Promise.reject(new Error(String(r.status))))
      .then((data: { meta: Meta; state: StateEvent }) => {
        if (cancel) return
        setMeta(data.meta)
        setState(data.state)
      })
      .catch(() => { if (!cancel) setErr('对局加载失败') })
    return () => { cancel = true }
  }, [matchId])

  // SSE subscription
  useEffect(() => {
    if (!meta || state?.phase === 'finished') return
    const es = new EventSource(withBasePath(`/api/pk/match/${matchId}/events`))
    es.addEventListener('state', (e) => {
      try {
        const snapshot = JSON.parse((e as MessageEvent).data) as StateEvent
        setState(snapshot)
        setPicked(snapshot.answeredUserIds?.includes(meta.selfId) ? -1 : null)
      } catch {}
    })
    es.addEventListener('countdown', (e) => {
      try {
        const data = JSON.parse((e as MessageEvent).data) as { remaining: number }
        setState((prev) => prev?.phase === 'countdown' ? { ...prev, countdownRemainingMs: data.remaining * 1000 } : prev)
      } catch {}
    })
    es.addEventListener('question', (e) => {
      try {
        const data = JSON.parse((e as MessageEvent).data) as {
          index: number; signId: number; choices: string[]; videoUrl?: string; deadlineMs: number | null
        }
        setPicked(null)
        setState((prev) => prev ? {
          ...prev,
          phase: 'in-progress',
          questionIndex: data.index,
          currentQuestion: { signId: data.signId, choices: data.choices, videoUrl: data.videoUrl },
          questionDeadlineMs: data.deadlineMs,
          countdownRemainingMs: 0,
          answeredUserIds: [],
        } : prev)
      } catch {}
    })
    es.addEventListener('answered', (e) => {
      try {
        const data = JSON.parse((e as MessageEvent).data) as {
          userId: string; scores: Record<string, number>
        }
        setState((prev) => prev ? { ...prev, scores: data.scores, answeredUserIds: [...new Set([...(prev.answeredUserIds ?? []), data.userId])] } : prev)
      } catch {}
    })
    es.addEventListener('finished', (e) => {
      try {
        const data = JSON.parse((e as MessageEvent).data) as {
          reason: 'finished' | 'quit-a' | 'quit-b' | 'timeout'
          scores: Record<string, number>
          winnerId: string | null
        }
        setState((prev) => prev ? {
          ...prev, phase: 'finished',
          scores: data.scores, winnerId: data.winnerId, endReason: data.reason,
        } : prev)
      } catch {}
      es.close()
    })
    es.onerror = () => { /* let auto-reconnect handle it */ }
    return () => es.close()
  }, [meta, matchId, state?.phase])

  // The finish event can arrive before the reward transaction commits.
  useEffect(() => {
    if (state?.phase !== 'finished' || state.settled) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let attempts = 0
    async function syncReward() {
      try {
        const response = await appFetch(`/api/pk/match/${matchId}/state`, { cache: 'no-store' })
        if (!response.ok) throw new Error('state unavailable')
        const data = await response.json() as { state: StateEvent }
        if (cancelled) return
        if (data.state.settled) { setState(data.state); return }
      } catch { if (cancelled) return }
      if (++attempts < 8) timer = setTimeout(syncReward, 1000)
      else setSettlementError(true)
    }
    void syncReward()
    return () => { cancelled = true; if (timer) clearTimeout(timer) }
  }, [matchId, state?.phase, state?.settled])

  // Lookup opponent nickname (best-effort — uses public profile by friend code via a lightweight endpoint).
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
      <div className="py-10">
        <Card className="text-center">
          <p className="text-ochre mb-3">{err}</p>
          <Button onClick={() => router.push('/pk')}>回到知识竞赛</Button>
        </Card>
      </div>
    )
  }
  if (!meta || !state) {
    return <div className="py-10 text-center text-bark/55">对局准备中…</div>
  }

  const selfScore = state.scores[meta.selfId] ?? 0
  const oppId = meta.selfId === meta.aId ? meta.bId : meta.aId
  const oppScore = state.scores[oppId] ?? 0

  if (state.phase === 'finished') {
    return (
      <div className="py-6 space-y-3">
        <CompletionDuel
          reason={(state.endReason ?? 'finished')}
          selfId={meta.selfId}
          aId={meta.aId}
          bId={meta.bId}
          scores={state.scores}
          winnerId={state.winnerId ?? null}
          selfXp={state.selfXp}
          settlementError={settlementError}
          onBack={() => router.push('/pk')}
        />
      </div>
    )
  }

  if (state.phase === 'countdown') {
    const sec = Math.ceil(state.countdownRemainingMs / 1000)
    return (
      <div className="py-10 text-center space-y-3 bloom-in" data-testid="duel-countdown">
        <p className="text-[13px] text-bark/55">即将开始</p>
        <p className="text-[14px] text-moss">{meta.theme} · {difficultyFromConfig(meta.modeConfig)?.label ?? '原有题组'}</p>
        <div className="brush-text text-[72px] text-hazel tabular-nums leading-none">
          {sec > 0 ? sec : '开始'}
        </div>
        <p className="text-[12px] text-bark/45">两人都已就位，倒计时 3 秒</p>
      </div>
    )
  }

  // in-progress
  const q = state.currentQuestion
  if (!q) {
    return <div className="py-10 text-center text-bark/55">等待下一题…</div>
  }

  async function pick(i: number) {
    if (submittingRef.current || picked !== null || state?.answeredUserIds?.includes(meta!.selfId)) return
    submittingRef.current = true
    setPicked(i)
    setActionError(null)
    try {
      const res = await appFetch(`/api/pk/match/${matchId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qIndex: state!.questionIndex, choice: i }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (data.error !== 'already-answered') { setPicked(null); setActionError('答案未提交，请重试或刷新对局。') }
      }
    } catch {
      setPicked(null)
      setActionError('连接中断，请重新提交答案。')
    } finally {
      submittingRef.current = false
    }
  }

  async function quit() {
    try {
      const response = await appFetch(`/api/pk/match/${matchId}/quit`, { method: 'POST' })
      if (!response.ok) throw new Error('quit failed')
    } catch { setActionError('退出未成功，请重试。') }
  }

  return (
    <div className="py-5 space-y-4 bloom-in">
      <p className="text-center text-[12px] text-moss">{meta.theme} · {difficultyFromConfig(meta.modeConfig)?.label ?? '原有题组'}</p>
      <DuelHud
        selfName="你"
        oppName={oppNick}
        selfScore={selfScore}
        oppScore={oppScore}
      />
      <DuelChoice
        signId={q.signId}
        videoUrl={q.videoUrl}
        choices={q.choices}
        questionIndex={state.questionIndex}
        total={15}
        deadlineMs={state.questionDeadlineMs}
        picked={picked}
        locked={picked !== null || !!state.answeredUserIds?.includes(meta.selfId)}
        onPick={pick}
      />
      {actionError && <p role="alert" className="text-center text-[12px] text-ochre">{actionError}</p>}
      <button
        onClick={quit}
        className="block mx-auto text-[12px] text-bark/45 hover:text-ochre underline-offset-2 hover:underline"
      >
        弃权
      </button>
    </div>
  )
}
