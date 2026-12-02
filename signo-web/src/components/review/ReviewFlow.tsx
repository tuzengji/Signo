'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { QuestionCard } from '@/components/learn/QuestionCard'
import { CompletionScreen } from '@/components/learn/CompletionScreen'
import { Mascot } from '@/components/forest/Mascot'
import { cn } from '@/lib/utils'
import { advanceQueue, correctCount } from '@/lib/curriculum/lessonQueue'
import type { LearnQuestion } from '@/lib/curriculum/types'
import type { ClearLessonResult } from '@/lib/curriculum/learn.schema'

type FinalAnswer = { choice: number; msSpent: number }

export function ReviewFlow({ query, chapter }: { query: string; chapter: boolean }) {
  const router = useRouter()
  const [queue, setQueue] = useState<LearnQuestion[] | null>(null)
  const [total, setTotal] = useState(0)
  const [turn, setTurn] = useState(0)
  const finalAnswersRef = useRef<Map<string, FinalAnswer>>(new Map())
  const startRef = useRef(0)
  const submittingRef = useRef(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [title, setTitle] = useState('今日复习')
  const [done, setDone] = useState<ClearLessonResult | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancel = false
    appFetch(`/api/learn/review?${query}`)
      .then((r) => {
        if (r.status === 401) { router.push('/login'); return null }
        return r.ok ? r.json() : Promise.reject(new Error(String(r.status)))
      })
      .then((data: { sessionId: string | null; questions: LearnQuestion[]; title: string } | null) => {
        if (cancel || !data) return
        setSessionId(data.sessionId)
        setTitle(data.title)
        setQueue(data.questions)
        setTotal(data.questions.length)
        setTurn(0)
        finalAnswersRef.current = new Map()
        startRef.current = Date.now()
      })
      .catch(() => { if (!cancel) setErr('复习加载失败') })
    return () => { cancel = true }
  }, [router, query])

  const completed = useMemo(
    () => (queue ? correctCount(total, queue.length) : 0),
    [queue, total],
  )

  async function submitReview() {
    if (submittingRef.current) return
    submittingRef.current = true
    setErr(null)
    try {
      const res = await appFetch('/api/learn/clear-review', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, answers: Array.from(finalAnswersRef.current.entries()).map(
          ([questionId, answer]) => ({ questionId, ...answer }),
        ) }),
      })
      if (res.status === 401) { router.push('/login'); return }
      if (!res.ok) throw new Error('settlement failed')
      setDone(await res.json())
    } catch { setErr('答题记录已保存，复习结算未完成，请重试。') }
    finally { submittingRef.current = false }
  }

  if (err) {
    return <div className="py-10"><Card><p className="text-ochre">{err}</p>
      {sessionId
        ? <Button onClick={submitReview} className="mt-3">重新结算</Button>
        : <Button onClick={() => window.location.reload()} className="mt-3">重新加载</Button>}
    </Card></div>
  }
  if (!queue) return <div className="quiz-screen items-center justify-center text-center text-bark/55">松鼠正在翻出那些藏起来的叶子…</div>

  if (total === 0) {
    return (
      <div className="quiz-screen items-center justify-center">
        <Card className="text-center">
          <Mascot name="squirrel" className="h-24 w-24 mx-auto text-moss opacity-80" />
          <h1 className="brush-text text-[22px] mt-2">{chapter ? '本章暂未记录错题' : '暂无待复习词语'}</h1>
          <p className="text-[13px] text-bark/60 mt-1">{chapter ? '本章的错题会自动出现在这里。' : '学过的词会按时间安排复习，也可以到词语本主动巩固。'}</p>
          <div className="mt-5 flex justify-center gap-2">
            <Link href="/"><Button>回到森林</Button></Link>
            <Link href="/wordbook"><Button variant="ink">打开词语本</Button></Link>
          </div>
        </Card>
      </div>
    )
  }

  if (done) {
    return (
      <CompletionScreen
        result={done}
        onBack={() => router.push('/')}
        perfectTitle="把所有叶子捡回来了"
        passingTitle="又拾起一些叶子"
        backLabel="回到森林"
      />
    )
  }

  const q = queue[0]

  async function onAnswered(choice: number, isCorrect: boolean) {
    const msSpent = Date.now() - startRef.current
    finalAnswersRef.current.set(q.id, { choice, msSpent })
    const nextQueue = advanceQueue(queue!, isCorrect)
    if (nextQueue.length > 0) {
      setQueue(nextQueue)
      setTurn((n) => n + 1)
      startRef.current = Date.now()
      return
    }
    await submitReview()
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
        <span className="text-[12px] text-bark/60">{title}</span>
        <span className="quiz-count tabular-nums">{completed + 1}/{total}</span>
      </div>
      <PebbleProgress total={total} completed={completed} current={completed} />
      <Card tilt="none" density="tight" className="quiz-card">
        <QuestionCard
          key={`${q.id}-${turn}`}
          questionId={q.id}
          type={q.type}
          promptText={q.promptText}
          contextText={q.contextText}
          practiceId={sessionId ?? undefined}
          origin="review"
          promptMediaPath={q.promptMediaPath}
          promptVideoUrl={q.promptVideoUrl}
          choices={q.choices}
          questionIndex={completed}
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
    <div className="quiz-progress flex items-center justify-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => {
        const state = i < completed ? 'done' : i === current ? 'now' : 'todo'
        return (
          <span
            key={i}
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
