'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from '@/components/ui/AppImage'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { LearnQuestion } from '@/lib/curriculum/types'
import type { ExamAnswer } from '@/lib/curriculum/exam.schema'
import { EXAM_QUESTION_COUNT } from '@/config/exam'
import { createClientId } from '@/lib/clientId'
import { SignMediaPair } from '@/components/learn/SignMediaPair'
import { SentenceClip } from '@/components/learn/SentenceClip'

type Phase = 'idle' | 'fetching' | 'asking' | 'wrong' | 'submitting' | 'done' | 'error'
type PassResult = { clearedLessonIds: string[]; lessonsCleared: number; xpDelta: number; leavesDelta: number }

export function ExamFlow({
  unitId,
  unitTitle,
  onPassed,
}: {
  unitId: string
  unitTitle: string
  onPassed: (r: PassResult) => void
}) {
  const router = useRouter()
  const [questions, setQuestions] = useState<LearnQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [errMsg, setErrMsg] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const answersRef = useRef<ExamAnswer[]>([])
  const submittingRef = useRef(false)
  const practiceId = useRef<string | undefined>(undefined)

  async function fetchPool() {
    setPhase('fetching')
    setErrMsg(null)
    try {
      const res = await appFetch('/api/exam/pool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unitId }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrMsg(
          data?.error === 'UNIT_ALREADY_PASSED'
            ? '本单元已通过综合复习。'
            : data?.error === 'NOT_ENOUGH_QUESTIONS'
              ? '本单元题目还不足，请稍后再来。'
              : '题目加载失败。',
        )
        setPhase('error')
        return
      }
      if (!Array.isArray(data.questions) || data.questions.length !== EXAM_QUESTION_COUNT) {
        throw new Error('Incomplete review')
      }
      answersRef.current = []
      practiceId.current = createClientId()
      setQuestions(data.questions as LearnQuestion[])
      setIndex(0)
      setPicked(null)
      setFeedback(null)
      setPhase('asking')
    } catch {
      setErrMsg('网络错误')
      setPhase('error')
    }
  }

  useEffect(() => {
    const id = window.setTimeout(() => {
      void fetchPool()
    }, 0)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function pick(i: number) {
    if (phase !== 'asking' || picked !== null) return
    setPicked(i)
    const q = questions[index]
    try {
      const res = await appFetch('/api/learn/grade-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: q.id, choice: i, origin: 'exam', practiceId: practiceId.current, eventId: createClientId(), msSpent: 0 }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrMsg('判分失败')
        setPhase('error')
        return
      }
      if (data.isCorrect) {
        setFeedback('correct')
        answersRef.current = [...answersRef.current, { questionId: q.id, choice: i }]
        await new Promise((r) => setTimeout(r, 500))
        const nextIndex = index + 1
        if (nextIndex >= questions.length) {
          await submit()
        } else {
          setFeedback(null)
          setPicked(null)
          setIndex(nextIndex)
        }
      } else {
        setFeedback('wrong')
        setPhase('wrong')
        await new Promise((r) => setTimeout(r, 1100))
        setRetryCount((n) => n + 1)
        await fetchPool()
      }
    } catch {
      setErrMsg('网络错误')
      setPhase('error')
    }
  }

  async function submit() {
    if (submittingRef.current) return
    submittingRef.current = true
    setPhase('submitting')
    try {
      const res = await appFetch('/api/exam/pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unitId, answers: answersRef.current, practiceId: practiceId.current }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrMsg(
          data?.error === 'UNIT_ALREADY_PASSED'
            ? '本单元已通过综合复习。'
            : '提交失败',
        )
        setPhase('error')
        return
      }
      setPhase('done')
      onPassed(data as PassResult)
    } finally {
      submittingRef.current = false
    }
  }

  if (phase === 'fetching') {
    return <div className="quiz-screen items-center justify-center text-center text-bark/55">林叶正在挑选 {EXAM_QUESTION_COUNT} 道题…</div>
  }

  if (phase === 'error') {
    return (
      <div className="quiz-screen items-center justify-center">
        <Card className="text-center py-8 space-y-3" data-testid="exam-error">
          <p className="text-ochre">{errMsg}</p>
          <Button onClick={() => router.push('/')}>回到森林</Button>
        </Card>
      </div>
    )
  }

  if (phase === 'submitting' || phase === 'done') {
    return <div className="quiz-screen items-center justify-center text-center text-bark/55">通过！正在结算…</div>
  }

  const q = questions[index]
  if (!q) return null
  const choicesAreImages = q.type === 'word2sign'
  const sentence = q.type === 'sentence-meaning'

  return (
    <div className="quiz-screen bloom-in">
      <div className="quiz-topbar text-[12px] text-bark/55">
        <button
          type="button"
          className="quiz-close-button"
          aria-label="回到森林"
          onClick={() => router.push('/')}
        >
          <BackIcon />
        </button>
        <span>{unitTitle} · 综合复习</span>
        <span className="quiz-count tabular-nums" data-testid="exam-progress">{index + 1}/{EXAM_QUESTION_COUNT}</span>
      </div>
      <div data-testid="exam-current-qid" data-qid={q.id} hidden />
      <ExamProgress count={questions.length} index={index} feedback={feedback} />

      <Card density="tight" className="quiz-card">
        <div className="quiz-question-card">
          {sentence && q.promptVideoUrl && <SentenceClip key={q.id} src={q.promptVideoUrl} />}
          {q.contextText && <div className="paper mb-3 rounded-xl border border-moss/25 bg-moss/5 p-3"><p className="mb-1 text-[11px] text-moss">实际交流</p><p className="whitespace-pre-line text-[14px] leading-relaxed text-ink">{q.contextText}</p></div>}
          {q.promptMediaPath && <SignMediaPair videoUrl={q.promptVideoUrl}><div className="quiz-media-wrap relative mx-auto w-full">
            <div className="quiz-media-paper paper rounded-[8px]">
              <div className="quiz-media-frame relative w-full rounded-[6px] overflow-hidden bg-oat border border-bark/10">
                {q.promptMediaPath && (
                  <Image
                    src={q.promptMediaPath}
                    alt="手语图"
                    fill
                    unoptimized
                    className="object-contain"
                    sizes="(max-width: 480px) 90vw, 340px"
                    priority
                    data-testid="exam-question"
                  />
                )}
              </div>
            </div>
          </div></SignMediaPair>}
          <div className="quiz-prompt text-center" data-testid={choicesAreImages || sentence ? 'exam-question' : undefined}>
            <p className="brush-text text-[18px] text-ink leading-tight">
              {sentence ? q.promptText : choicesAreImages ? <>找出手语：<span className="text-moss">{q.promptText}</span></> : '这是哪一个？'}
            </p>
            <p className="mt-0.5 text-[11px] text-bark/55">{sentence ? '选出这句手语的意思' : choicesAreImages ? '从下面 4 张图里选一张' : '请选择对应的词语'}</p>
          </div>
          <ul className={choicesAreImages ? 'quiz-choice-grid grid grid-cols-2 gap-2.5' : 'quiz-choice-list grid grid-cols-1 gap-2'}>
            {q.choices.map((c, i) => {
              const isPicked = picked === i
              const correctRing = feedback === 'correct' && isPicked
              const wrongRing = feedback === 'wrong' && isPicked
              return (
                <li key={i}>
                  {choicesAreImages ? (
                    <button
                      type="button"
                      className={cn(
                        'quiz-image-choice w-full paper rounded-[12px] p-1.5 transition-all',
                        correctRing && 'ring-2 ring-moss bg-moss/10',
                        wrongRing && 'ring-2 ring-ochre bg-ochre/5',
                      )}
                      data-testid={`exam-choice-${i}`}
                      aria-label={`选项 ${String.fromCharCode(65 + i)}`}
                      disabled={picked !== null || phase !== 'asking'}
                      onClick={() => pick(i)}
                    >
                      <div className="quiz-choice-image-frame relative w-full rounded-[8px] overflow-hidden bg-oat">
                        <Image src={c} alt={`选项 ${String.fromCharCode(65 + i)}`} fill unoptimized className="object-contain" sizes="40vw" />
                      </div>
                      <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-bark/10 text-[11px] text-bark/70">
                        {String.fromCharCode(65 + i)}
                      </span>
                    </button>
                  ) : <Button
                    variant="ink"
                    size="lg"
                    className={cn(
                      'quiz-text-choice w-full justify-start',
                      sentence && 'h-auto min-h-12 py-2',
                      correctRing && 'bg-moss text-cream border-moss',
                      wrongRing && 'bg-ochre/90 text-cream border-ochre',
                    )}
                    data-testid={`exam-choice-${i}`}
                    disabled={picked !== null || phase !== 'asking'}
                    onClick={() => pick(i)}
                  >
                    <span className="flex items-center gap-3 w-full">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-bark/10 text-bark/70 text-[12px] tabular-nums font-medium">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="flex-1 text-left text-[14px] leading-tight">{c}</span>
                    </span>
                  </Button>}
                </li>
              )
            })}
          </ul>
        </div>
      </Card>

      {feedback === 'wrong' && (
        <Card density="tight" className="quiz-feedback text-center text-[13px] text-ochre" data-testid="exam-feedback-wrong">
          答错了 · 重新抽取 {EXAM_QUESTION_COUNT} 道题，从头再来
        </Card>
      )}
      {retryCount > 0 && phase === 'asking' && (
        <p className="text-center text-[11px] text-bark/45">已重抽 {retryCount} 次</p>
      )}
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

function ExamProgress({
  count, index, feedback,
}: { count: number; index: number; feedback: 'correct' | 'wrong' | null }) {
  return (
    <div className="mx-auto flex w-full max-w-[480px] items-center justify-center gap-1">
      {Array.from({ length: count }).map((_, i) => {
        const state = i < index ? 'done' : i === index ? 'now' : 'todo'
        const tinted =
          i === index && feedback === 'correct' ? 'bg-moss' :
          i === index && feedback === 'wrong' ? 'bg-ochre' : null
        return (
          <span
            key={i}
            className={cn(
              'h-2 min-w-0 max-w-6 flex-1 rounded-full transition-colors',
              tinted ?? (
                state === 'done' ? 'bg-hazel' :
                state === 'now' ? 'bg-bark/30' : 'bg-bark/10'
              ),
            )}
          />
        )
      })}
    </div>
  )
}
