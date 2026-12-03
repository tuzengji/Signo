'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from '@/components/ui/AppImage'
import { Button } from '@/components/ui/button'
import { QuizTop, QuizStatus } from '@/components/learn/QuizChrome'
import { MistakeToggle } from '@/components/learn/MistakeToggle'
import { cn } from '@/lib/utils'
import type { LearnQuestion } from '@/lib/curriculum/types'
import type { ExamAnswer } from '@/lib/curriculum/exam.schema'
import { EXAM_QUESTION_COUNT } from '@/config/exam'
import { createClientId } from '@/lib/clientId'
import { SignMediaPair } from '@/components/learn/SignMediaPair'
import { SentenceClip } from '@/components/learn/SentenceClip'
import { feel } from '@/lib/feel'

type Phase = 'idle' | 'fetching' | 'asking' | 'wrong' | 'submitting' | 'submit-failed' | 'done' | 'error'
type PassResult = { clearedLessonIds: string[]; lessonsCleared: number; xpDelta: number; leavesDelta: number; unlockedUnits?: { id: string; title: string }[] }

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
  const [pickError, setPickError] = useState(false)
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
    setPickError(false)
    const q = questions[index]
    try {
      const res = await appFetch('/api/learn/grade-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: q.id, choice: i, origin: 'exam', practiceId: practiceId.current, eventId: createClientId(), msSpent: 0 }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error('grade failed')
      if (data.isCorrect) {
        feel.correct(Math.min(index + 1, 8))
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
        feel.wrong()
        setFeedback('wrong')
        setPhase('wrong')
        await new Promise((r) => setTimeout(r, 1100))
        setRetryCount((n) => n + 1)
        await fetchPool()
      }
    } catch {
      // 判分没有成功：留在这一题，可以再选一次，不必整套重来
      setPicked(null)
      setPickError(true)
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
        if (data?.error === 'UNIT_ALREADY_PASSED') {
          setErrMsg('本单元已通过综合复习。')
          setPhase('error')
        } else {
          setPhase('submit-failed')
        }
        return
      }
      setPhase('done')
      onPassed(data as PassResult)
    } catch {
      // 20 题已经全部答对，提交没成功时保留答案，可以再交一次
      setPhase('submit-failed')
    } finally {
      submittingRef.current = false
    }
  }

  if (phase === 'idle' || phase === 'fetching') {
    return <QuizStatus loading>林叶正在挑选 {EXAM_QUESTION_COUNT} 道题…</QuizStatus>
  }

  if (phase === 'error') {
    return (
      <QuizStatus>
        <div className="stack items-center" data-testid="exam-error">
          <p className="notice notice--bad">{errMsg}</p>
          <div className="btn-row justify-center">
            {errMsg !== '本单元已通过综合复习。' && <Button onClick={() => void fetchPool()}>再试一次</Button>}
            <Button variant="ink" onClick={() => router.push('/')}>回到森林</Button>
          </div>
        </div>
      </QuizStatus>
    )
  }

  if (phase === 'submit-failed') {
    return (
      <QuizStatus>
        <p className="notice notice--bad">20 题都答对了，但提交没有成功。答案还在，请再交一次。</p>
        <Button onClick={() => void submit()}>重新提交</Button>
      </QuizStatus>
    )
  }

  if (phase === 'submitting' || phase === 'done') {
    return <QuizStatus loading>通过！正在结算…</QuizStatus>
  }

  const q = questions[index]
  if (!q) return null
  const choicesAreImages = q.type === 'word2sign'
  const sentence = q.type === 'sentence-meaning'
  const locked = picked !== null || phase !== 'asking'

  return (
    <div className="quiz quiz-screen">
      <QuizTop backLabel="回到森林" onBack={() => router.push('/')} total={EXAM_QUESTION_COUNT} completed={index + (feedback === 'correct' ? 1 : 0)} current={index + 1} combo={index + (feedback === 'correct' ? 1 : 0)}
        context={`${unitTitle} · 综合复习`} countTestId="exam-progress" />
      <div data-testid="exam-current-qid" data-qid={q.id} hidden />

      <div className="quiz-body quiz-question-card" key={`${retryCount}-${q.id}`}>
        {sentence && q.promptVideoUrl && <SentenceClip key={q.id} src={q.promptVideoUrl} />}
        {q.contextText && <div className="context"><p className="context-label">实际交流</p><p className="context-text">{q.contextText}</p></div>}
        {q.promptMediaPath && <SignMediaPair videoUrl={q.promptVideoUrl}>
          <div className="sign-hero">
            <div className="sign-frame">
              <Image src={q.promptMediaPath} alt="手语图" fill unoptimized sizes="(max-width: 480px) 90vw, 420px" priority data-testid="exam-question" />
            </div>
          </div>
        </SignMediaPair>}
        <div className="quiz-prompt" data-testid={choicesAreImages || sentence ? 'exam-question' : undefined}>
          <h2>{sentence ? q.promptText : choicesAreImages ? <>找出手语：<em>{q.promptText}</em></> : '这是哪一个？'}</h2>
        </div>
        <ul className={cn('choices', choicesAreImages ? 'choices--pictures quiz-choice-grid' : 'quiz-choice-list')}>
          {q.choices.map((c, i) => {
            const isPicked = picked === i
            const state = cn(isPicked && (feedback === 'correct' ? 'is-correct' : feedback === 'wrong' ? 'is-wrong' : 'is-picked'), picked !== null && !isPicked && 'is-dim')
            const letter = String.fromCharCode(65 + i)
            return (
              <li key={i}>
                {choicesAreImages ? (
                  <button type="button" className={cn('choice choice--picture', state)} data-testid={`exam-choice-${i}`} aria-label={`选项 ${letter}`} disabled={locked} onClick={() => pick(i)}>
                    <span className="sign-frame"><Image src={c} alt={`选项 ${letter}`} fill unoptimized sizes="40vw" /></span>
                    <span className="choice-letter num">{letter}</span>
                  </button>
                ) : (
                  <button type="button" className={cn('choice', state)} data-testid={`exam-choice-${i}`} disabled={locked} onClick={() => pick(i)}>
                    <span className="choice-letter num">{letter}</span>
                    <span className="choice-text">{c}</span>
                  </button>
                )}
              </li>
            )
          })}
        </ul>

        <MistakeToggle questionId={q.id} />

        {pickError && <p role="alert" className="notice notice--bad">这一题没有判上分，请再选一次。</p>}
        {feedback === 'wrong' && (
          <p className="notice notice--bad quiz-feedback text-center" data-testid="exam-feedback-wrong">
            答错了 · 重新抽取 {EXAM_QUESTION_COUNT} 道题，从头再来
          </p>
        )}
      </div>
    </div>
  )
}
