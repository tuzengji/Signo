'use client'

import { appFetch, withBasePath } from '@/lib/basePath'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { QuestionCard } from '@/components/learn/QuestionCard'
import { CompletionScreen } from '@/components/learn/CompletionScreen'
import { QuizTop, QuizStatus } from '@/components/learn/QuizChrome'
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
  const [settling, setSettling] = useState<'idle' | 'busy' | 'failed'>('idle')
  // 连对：现在连着答对了几题，以及这一关里最长连了几题
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)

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

  // 提前取好下一题的图，翻题时不用等
  const upcoming = queue?.[1]
  useEffect(() => {
    if (!upcoming) return
    const paths = upcoming.type === 'word2sign' ? upcoming.choices : upcoming.promptMediaPath ? [upcoming.promptMediaPath] : []
    for (const path of paths) new window.Image().src = withBasePath(path)
  }, [upcoming])

  const completed = useMemo(
    () => (queue ? correctCount(total, queue.length) : 0),
    [queue, total],
  )

  if (err) {
    return (
      <QuizStatus>
        <p className="notice notice--bad">{err}</p>
        <Button onClick={() => router.push('/')}>回到首页</Button>
      </QuizStatus>
    )
  }
  if (!queue) return <QuizStatus loading>正在准备题目…</QuizStatus>
  if (total === 0) return <QuizStatus><p>这一关还没有题目。</p><Button onClick={() => router.push('/')}>回到首页</Button></QuizStatus>
  if (done) return <CompletionScreen result={done} bestCombo={bestCombo} onBack={() => { router.push('/'); router.refresh() }} />

  async function settle() {
    if (submittingRef.current) return
    submittingRef.current = true
    setSettling('busy')
    const payload = {
      lessonId,
      practiceId,
      answers: Array.from(finalAnswersRef.current.entries()).map(
        ([questionId, a]) => ({ questionId, choice: a.choice, msSpent: a.msSpent }),
      ),
    }
    try {
      const res = await appFetch('/api/learn/clear-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.status === 401) { router.push('/login'); return }
      if (!res.ok) throw new Error(String(res.status))
      setDone(await res.json())
    } catch {
      // 网络断开或服务器出错时留在原地，答题记录还在，可以再结算一次
      setSettling('failed')
    } finally {
      submittingRef.current = false
    }
  }

  if (settling !== 'idle') {
    return (
      <QuizStatus loading={settling === 'busy'}>
        {settling === 'busy' ? '正在数叶子…' : <>
          <p className="notice notice--bad">结算失败，答题记录还在。</p>
          <Button onClick={settle}>重新结算</Button>
          <Button variant="ghost" onClick={() => router.push('/')}>回到首页</Button>
        </>}
      </QuizStatus>
    )
  }

  const q = queue[0]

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
      window.scrollTo(0, 0)
      return
    }
    await settle()
  }

  return (
    <div className="quiz quiz-screen">
      <QuizTop backLabel="回到首页" onBack={() => router.push('/')} total={total} completed={completed} combo={combo} />
      {sentenceCount > 0 && (
        <p className="tag tag--leaf quiz-stage" data-testid="lesson-stage">
          {q.type === 'sentence-meaning' ? '2 / 2　短句理解' : '1 / 2　词语练习'}
        </p>
      )}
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
