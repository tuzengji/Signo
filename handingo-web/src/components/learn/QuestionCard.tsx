'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useRef, useState } from 'react'
import Image from '@/components/ui/AppImage'
import { Button } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'
import { createClientId } from '@/lib/clientId'
import { feel } from '@/lib/feel'
import { SignMediaPair } from './SignMediaPair'
import { MistakeToggle } from './MistakeToggle'
import { SentenceClip } from './SentenceClip'
import { WordLinks, WordStudyModal } from '@/components/sentences/SentencePractice'
import type { QuestionType, SentenceFeedback } from '@/lib/curriculum/types'

type Feedback = {
  picked: number
  isCorrect: boolean
  correctIndex: number
  explanation: string | null
  illustrations?: { url: string; label: string }[]
  answerVideoUrl?: string
  sentence?: SentenceFeedback
  /** 答完这一题之后连对了几题（判分那一刻记下来；之后外面传进来的 combo 已经是更新过的了） */
  streak: number
}

type Props = {
  questionId: string
  type?: QuestionType
  promptText: string | null
  contextText?: string | null
  practiceId?: string
  origin?: 'lesson' | 'review' | 'exam'
  promptMediaPath: string | null
  promptVideoUrl?: string
  choices: string[]
  questionIndex: number
  totalCount: number
  onAnswered: (choiceIdx: number, isCorrect: boolean) => void
  /** 这一题之前已经连着答对了几题 */
  combo?: number
  /** 判分一出来就调用（早于点「下一题」），用来更新连对数 */
  onGraded?: (isCorrect: boolean) => void
}

const LETTERS = ['A', 'B', 'C', 'D']
const PRAISE = ['答对了！', '漂亮！', '就是这个！', '很稳！', '好眼力！']

export function QuestionCard({
  questionId,
  type = 'sign2word',
  promptText,
  contextText,
  practiceId,
  origin = 'lesson',
  promptMediaPath,
  promptVideoUrl,
  choices,
  questionIndex,
  totalCount,
  onAnswered,
  combo = 0,
  onGraded,
}: Props) {
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [pending, setPending] = useState(false)
  const [pendingPick, setPendingPick] = useState<number | null>(null)
  const [failedPick, setFailedPick] = useState<number | null>(null)
  const [selectedWord, setSelectedWord] = useState<string | null>(null)
  const clock = useRef({ started: 0, timeOrigin: 0 })
  useEffect(() => {
    const started = performance.now()
    clock.current = { started, timeOrigin: Date.now() - started }
  }, [])
  const eventId = useRef<string | null>(null)
  const elapsed = useRef(0)
  const feedbackBox = useRef<HTMLDivElement>(null)
  const choicesAreImages = type === 'word2sign'
  const sentence = type === 'sentence-meaning'
  const locked = feedback !== null || pending || failedPick !== null

  async function pick(i: number, timeStamp: number) {
    if (locked) return
    const relativeTime = timeStamp > 1e12 ? timeStamp - clock.current.timeOrigin : timeStamp
    elapsed.current = Math.min(86400000, Math.max(0, Math.round(relativeTime - clock.current.started)))
    await send(i)
  }

  async function send(i: number) {
    setPending(true)
    setPendingPick(i)
    try {
      eventId.current ??= createClientId()
      const res = await appFetch('/api/learn/grade-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, choice: i, eventId: eventId.current, practiceId, origin, msSpent: elapsed.current }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error ?? 'grade failed')
      setFeedback({ picked: i, ...data, streak: data.isCorrect ? combo + 1 : 0 })
      setFailedPick(null)
      // 手感：先有声音和震动，再更新连对数（这一下是这位同学自己点出来的，浏览器允许发声）
      if (data.isCorrect) feel.correct(combo + 1)
      else feel.wrong()
      onGraded?.(Boolean(data.isCorrect))
    } catch {
      setFailedPick(i)
    } finally {
      setPending(false)
    }
  }

  function onNext() {
    if (!feedback) return
    onAnswered(feedback.picked, feedback.isCorrect)
  }

  // 反馈出现后把它滚进视野（长解释在小屏上会被挡住）
  useEffect(() => {
    if (feedback) feedbackBox.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [feedback])

  // 键盘：1–4 或 A–D 选择，回车进入下一题。弹层打开或正在输入时不响应。
  const keys = useRef({ pick, onNext, locked, count: choices.length, hasFeedback: false })
  useEffect(() => {
    keys.current = { pick, onNext, locked, count: choices.length, hasFeedback: feedback !== null }
  })
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, video, dialog, [contenteditable]') || document.querySelector('dialog[open]')) return
      const state = keys.current
      if (event.key === 'Enter' && state.hasFeedback && !(target instanceof HTMLButtonElement) && !(target instanceof HTMLAnchorElement)) {
        event.preventDefault()
        state.onNext()
        return
      }
      const index = /^[1-4]$/.test(event.key) ? Number(event.key) - 1 : LETTERS.indexOf(event.key.toUpperCase())
      if (index >= 0 && index < state.count && !state.locked) {
        event.preventDefault()
        void state.pick(index, performance.now())
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function choiceState(i: number) {
    if (!feedback) return cn(pending && (i === pendingPick ? 'is-picked' : 'is-pending'))
    if (i === feedback.correctIndex) return 'is-correct'
    if (i === feedback.picked && !feedback.isCorrect) return 'is-wrong'
    return 'is-dim'
  }

  const hasNotes = !!feedback && (!!feedback.sentence || !!feedback.explanation || !!feedback.illustrations?.length)
  const correctLabel = feedback
    ? choicesAreImages && feedback.correctIndex >= 0 ? LETTERS[feedback.correctIndex] : choices[feedback.correctIndex] ?? '?'
    : ''

  return (
    <>
      <div className="quiz-body quiz-question-card">
        {sentence && promptVideoUrl && <SentenceClip src={promptVideoUrl} />}
        {contextText && <div className="context" data-testid="communication-context">
          <p className="context-label">实际交流</p>
          <p className="context-text">{contextText}</p>
        </div>}
        {promptMediaPath && (
          <SignMediaPair videoUrl={promptVideoUrl}>
            <div className="sign-hero">
              <div className="sign-frame">
                <Image
                  src={promptMediaPath}
                  alt={promptText ?? '手语图'}
                  fill
                  unoptimized
                  sizes="(max-width: 480px) 90vw, 420px"
                  priority
                  data-testid="question-image"
                />
              </div>
            </div>
          </SignMediaPair>
        )}
        {choicesAreImages && feedback?.answerVideoUrl && choices[feedback.correctIndex] && (
          <SignMediaPair videoUrl={feedback.answerVideoUrl}>
            <div className="sign-frame">
              <Image src={choices[feedback.correctIndex]} alt="正确手语图示" fill unoptimized sizes="40vw" />
            </div>
          </SignMediaPair>
        )}

        <div className="quiz-prompt">
          <h2>
            {sentence ? promptText : choicesAreImages || !promptMediaPath ? (
              <>找出手语：<em>{promptText}</em></>
            ) : (
              '这是哪一个？'
            )}
          </h2>
          <p className="sr-only">第 {questionIndex + 1} 题，共 {totalCount} 题</p>
        </div>

        {choicesAreImages ? (
          <ul className="choices choices--pictures quiz-choice-grid">
            {choices.map((src, i) => (
              <li key={i}>
                <button
                  type="button"
                  data-testid={`choice-${i}`}
                  disabled={locked}
                  onClick={(event) => pick(i, event.timeStamp)}
                  className={cn('choice choice--picture', choiceState(i))}
                >
                  <span className="sign-frame">
                    <Image src={src} alt={`选项 ${LETTERS[i]}`} fill unoptimized sizes="40vw" />
                  </span>
                  <span className="choice-letter num">{LETTERS[i]}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="choices quiz-choice-list">
            {choices.map((c, i) => (
              <li key={i}>
                <button
                  type="button"
                  className={cn('choice', choiceState(i))}
                  onClick={(event) => pick(i, event.timeStamp)}
                  disabled={locked}
                  data-testid={`choice-${i}`}
                >
                  <span className="choice-letter num">{LETTERS[i]}</span>
                  <span className="choice-text">{c}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {!feedback && <MistakeToggle questionId={questionId} />}

        {failedPick !== null && <div role="alert" className="notice notice--bad">
          答案尚未确认，请重试。
          <Button variant="heart" onClick={() => send(failedPick)} disabled={pending} className="btn--block mt-3">{pending ? '正在重试…' : '重新提交'}</Button>
        </div>}

        {feedback && hasNotes && (
          <div ref={feedbackBox} className="feedback quiz-feedback">
            {feedback.sentence && <p className="feedback-text"><strong>这句手语的意思</strong>{feedback.sentence.translation}</p>}
            {feedback.explanation && <p className="feedback-text quiz-feedback-explanation">{sentence && <strong>句意解释</strong>}{feedback.explanation}</p>}
            {feedback.sentence && <WordLinks title="复习句中的词语" words={feedback.sentence.words} onWord={setSelectedWord} />}
            {selectedWord && feedback.sentence && <WordStudyModal word={selectedWord} dictionary={feedback.sentence.dictionary} onClose={() => setSelectedWord(null)} />}
            {!!feedback.illustrations?.length && (
              <div className="figures" aria-label="动作图示">
                {feedback.illustrations.map((item) => (
                  <figure key={item.url} className="figure">
                    <Image src={item.url} alt={item.label} width={112} height={64} unoptimized />
                    <figcaption>{item.label}</figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {feedback && (
        <div className={cn('quiz-action', feedback.isCorrect ? 'is-good' : 'is-bad')} data-testid="answer-feedback" role="status">
          <div className="verdict">
            <span className="verdict-mark"><Riso name={feedback.isCorrect ? 'check' : 'cross'} size={26} plain /></span>
            <div className="verdict-text">
              <p className="verdict-title">{feedback.isCorrect ? PRAISE[(questionIndex + feedback.streak) % PRAISE.length] : '答错了'}</p>
              {feedback.isCorrect
                ? sentence && <p className="verdict-note">{choices[feedback.correctIndex]}</p>
                : <p className="verdict-note">正确答案：{correctLabel}</p>}
            </div>
            {feedback.streak >= 2 && (
              <span className="verdict-combo" data-testid="verdict-combo"><Riso name="flame" size={22} /><small>连对</small><span className="num">{feedback.streak}</span></span>
            )}
          </div>
          <div className="quiz-next-row">
            <MistakeToggle questionId={questionId} variant="block" nudge={!feedback.isCorrect} />
            <Button variant={feedback.isCorrect ? 'good' : 'heart'} size="lg" onClick={onNext} data-testid="next-question" className="quiz-next-button">
              {feedback.isCorrect ? '继续' : '记住了，继续'}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
