'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button, buttonClass } from '@/components/ui/button'
import { QuestionCard } from '@/components/learn/QuestionCard'
import { CompletionScreen } from '@/components/learn/CompletionScreen'
import { QuizTop, QuizStatus } from '@/components/learn/QuizChrome'
import { Mascot } from '@/components/forest/Mascot'
import { advanceQueue, correctCount } from '@/lib/curriculum/lessonQueue'
import type { LearnQuestion } from '@/lib/curriculum/types'
import type { ClearLessonResult } from '@/lib/curriculum/learn.schema'

type FinalAnswer = { choice: number; msSpent: number }

export function ReviewFlow({ query }: { query: string }) {
  const router = useRouter()
  const [queue, setQueue] = useState<LearnQuestion[] | null>(null)
  const [total, setTotal] = useState(0)
  const [turn, setTurn] = useState(0)
  const finalAnswersRef = useRef<Map<string, FinalAnswer>>(new Map())
  const startRef = useRef(0)
  const submittingRef = useRef(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [title, setTitle] = useState('今日复习')
  const [fromBook, setFromBook] = useState(false)
  const [done, setDone] = useState<ClearLessonResult | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)

  useEffect(() => {
    let cancel = false
    appFetch(`/api/learn/review?${query}`)
      .then((r) => {
        if (r.status === 401) { router.push('/login'); return null }
        return r.ok ? r.json() : Promise.reject(new Error(String(r.status)))
      })
      .then((data: { sessionId: string | null; questions: LearnQuestion[]; title: string; fromBook: boolean } | null) => {
        if (cancel || !data) return
        setSessionId(data.sessionId)
        setTitle(data.title)
        setFromBook(data.fromBook)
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
    return <QuizStatus>
      <p className="notice notice--bad">{err}</p>
      {sessionId
        ? <Button onClick={submitReview}>重新结算</Button>
        : <Button onClick={() => window.location.reload()}>重新加载</Button>}
      <Button variant="ghost" onClick={() => router.push('/')}>回到森林</Button>
    </QuizStatus>
  }
  if (!queue) return <QuizStatus loading>松鼠正在翻出那些藏起来的叶子…</QuizStatus>

  if (total === 0) {
    return (
      <QuizStatus>
        <Mascot name="squirrel" className="h-28 w-28 bob" />
        <div>
          <h1 className="status-title">{fromBook ? '错题本里没有可练的题' : '暂无待复习词语'}</h1>
        </div>
        <div className="btn-row justify-center">
          <Link href="/" className={buttonClass('primary')}>回到森林</Link>
          <Link href="/mistakes" className={buttonClass('ink')}>打开错题本</Link>
        </div>
      </QuizStatus>
    )
  }

  if (done) {
    return (
      <CompletionScreen
        result={done}
        bestCombo={bestCombo}
        onBack={() => { router.push(fromBook ? '/mistakes' : '/'); router.refresh() }}
        perfectTitle="把所有叶子捡回来了"
        passingTitle="又拾起一些叶子"
        backLabel={fromBook ? '回到错题本' : '回到森林'}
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
      window.scrollTo(0, 0)
      return
    }
    await submitReview()
  }

  return (
    <div className="quiz quiz-screen">
      <QuizTop backLabel={fromBook ? '回到错题本' : '回到森林'} onBack={() => router.push(fromBook ? '/mistakes' : '/')} total={total} completed={completed} context={title} combo={combo} />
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
        combo={combo}
        onGraded={(isCorrect) => {
          const next = isCorrect ? combo + 1 : 0
          setBestCombo((best) => Math.max(best, next))
          setCombo(next)
        }}
      />
    </div>
  )
}
