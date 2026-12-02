'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { QuestionCard } from '@/components/learn/QuestionCard'
import { CompletionScreen } from '@/components/learn/CompletionScreen'
import { cn } from '@/lib/utils'
import { advanceLessonQueue, correctCount } from '@/lib/curriculum/lessonQueue'
import type { LearnQuestion } from '@/lib/curriculum/types'
import type { ClearLessonResult } from '@/lib/curriculum/learn.schema'
import { createClientId } from '@/lib/clientId'

type FinalAnswer = { choice: number; msSpent: number }

export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>()
  const router = useRouter()

  const [queue, setQueue] = useState<LearnQuestion[] | null>(null)
  const [total, setTotal] = useState(0)
  const [sentenceCount, setSentenceCount] = useState(0)
  const [turn, setTurn] = useState(0)
  const finalAnswersRef = useRef<Map<string, FinalAnswer>>(new Map())
  const startRef = useRef(0)
  const submittingRef = useRef(false)
  const [practiceId, setPracticeId] = useState<string | undefined>(undefined)
  const [done, setDone] = useState<ClearLessonResult | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancel = false
    appFetch(`/api/learn/lesson/${lessonId}`)
      .then((r) => {
        if (r.status === 401) { router.push('/login'); return null }
        if (r.status === 403) return Promise.reject(new Error('locked'))
        return r.ok ? r.json() : Promise.reject(new Error(String(r.status)))
      })
      .then((data: LearnQuestion[] | null) => {
        if (cancel || !data) return
        setPracticeId(createClientId())
        setQueue(data)
        setTotal(data.length)
        setSentenceCount(data.filter((question) => question.type === 'sentence-meaning').length)
        setTurn(0)
        finalAnswersRef.current = new Map()
        startRef.current = Date.now()
      })
      .catch((error) => {
        if (!cancel) {
          setErr(error instanceof Error && error.message === 'locked'
            ? '先完成前面的关卡，后面的路才会亮起来。'
            : '关卡加载失败')
        }
      })
    return () => { cancel = true }
  }, [lessonId, router])

  const completed = useMemo(
    () => (queue ? correctCount(total, queue.length) : 0),
    [queue, total],
  )

  if (err) {
    return (
      <div className="py-10">
        <Card className="text-center">
          <p className="text-ochre mb-4">{err}</p>
          <Button onClick={() => router.push('/')}>回到森林</Button>
        </Card>
      </div>
    )
  }
  if (!queue) return <div className="quiz-screen items-center justify-center text-center text-bark/55">林叶正在翻开…</div>
  if (total === 0) {
    return <div className="py-10"><Card><p className="text-bark/70">这关还没有叶子。</p></Card></div>
  }
  if (done) return <CompletionScreen result={done} onBack={() => router.push('/')} />

  const q = queue[0]
  const currentPebble = completed

  async function onAnswered(choice: number, isCorrect: boolean) {
    const msSpent = Date.now() - startRef.current
    // Always record the most recent answer for this question. Because queue only
    // drains on a correct pick, the map's last write per id is the winning one.
    finalAnswersRef.current.set(q.id, { choice, msSpent })
    const nextQueue = advanceLessonQueue(queue!, isCorrect)
    if (nextQueue.length > 0) {
      setQueue(nextQueue)
      setTurn((n) => n + 1)
      startRef.current = Date.now()
      return
    }
    if (submittingRef.current) return
    submittingRef.current = true
    const payload = {
      lessonId,
      practiceId,
      answers: Array.from(finalAnswersRef.current.entries()).map(
        ([questionId, a]) => ({ questionId, choice: a.choice, msSpent: a.msSpent }),
      ),
    }
    const res = await appFetch('/api/learn/clear-lesson', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.status === 401) { router.push('/login'); return }
    if (!res.ok) { setErr('结算失败'); submittingRef.current = false; return }
    setDone(await res.json())
  }

  return (
    <div className="quiz-screen bloom-in">
      <div className="quiz-topbar">
        <button
          type="button"
          className="quiz-close-button"
          aria-label="回到森林"
          onClick={() => router.push('/')}
        >
          <BackIcon />
        </button>
        <PebbleProgress total={total} completed={completed} current={currentPebble} />
        <span className="quiz-count tabular-nums">{currentPebble + 1}/{total}</span>
      </div>
      {sentenceCount > 0 && (
        <p className="text-center text-[13px] font-medium text-moss" data-testid="lesson-stage">
          {q.type === 'sentence-meaning' ? '2 / 2　短句理解' : '1 / 2　词语练习'}
        </p>
      )}
      <Card tilt="none" density="tight" className="quiz-card">
        <QuestionCard
          key={`${q.id}-${turn}`}
          questionId={q.id}
          type={q.type}
          promptText={q.promptText}
          contextText={q.contextText}
          practiceId={practiceId}
          promptMediaPath={q.promptMediaPath}
          promptVideoUrl={q.promptVideoUrl}
          choices={q.choices}
          questionIndex={currentPebble}
          totalCount={total}
          onAnswered={onAnswered}
        />
      </Card>
    </div>
  )
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 6 L9 12 L15 18" />
    </svg>
  )
}

function PebbleProgress({ total, completed, current }: { total: number; completed: number; current: number }) {
  return (
    <div className="quiz-progress flex items-center justify-center gap-1.5 py-1">
      {Array.from({ length: total }).map((_, i) => {
        const state = i < completed ? 'done' : i === current ? 'now' : 'todo'
        return (
          <span
            key={i}
            aria-label={`第 ${i + 1} 题 ${state}`}
            className={cn(
              'transition-all duration-300',
              state === 'done' && 'h-2 w-2 rounded-full bg-moss',
              state === 'now' && 'h-2.5 w-7 rounded-full bg-hazel shadow-[0_0_0_4px_rgba(126,162,85,0.15)]',
              state === 'todo' && 'h-2 w-2 rounded-full bg-bark/15',
            )}
          />
        )
      })}
    </div>
  )
}
