'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useRef, useState } from 'react'
import Image from '@/components/ui/AppImage'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { createClientId } from '@/lib/clientId'
import { SignMediaPair } from './SignMediaPair'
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
}

type Props = {
  questionId: string
  type?: QuestionType
  promptText: string | null
  contextText?: string | null
  practiceId?: string
  origin?: 'lesson' | 'review'
  promptMediaPath: string | null
  promptVideoUrl?: string
  choices: string[]
  questionIndex: number
  totalCount: number
  onAnswered: (choiceIdx: number, isCorrect: boolean) => void
}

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
}: Props) {
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [pending, setPending] = useState(false)
  const [failedPick, setFailedPick] = useState<number | null>(null)
  const [selectedWord, setSelectedWord] = useState<string | null>(null)
  const clock = useRef({ started: 0, timeOrigin: 0 })
  useEffect(() => {
    const started = performance.now()
    clock.current = { started, timeOrigin: Date.now() - started }
  }, [])
  const eventId = useRef<string | null>(null)
  const elapsed = useRef(0)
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
    try {
      eventId.current ??= createClientId()
      const res = await appFetch('/api/learn/grade-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, choice: i, eventId: eventId.current, practiceId, origin, msSpent: elapsed.current }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error ?? 'grade failed')
      setFeedback({ picked: i, ...data })
      setFailedPick(null)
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

  function choiceClass(i: number, base: string, pickedStyle: string, correctStyle: string, wrongStyle: string) {
    if (!feedback) return cn(base, pending && 'opacity-60')
    if (i === feedback.correctIndex) return cn(base, correctStyle)
    if (i === feedback.picked && !feedback.isCorrect) return cn(base, wrongStyle)
    return cn(base, 'opacity-45')
  }

  return (
    <div className="quiz-question-card">
      {sentence && promptVideoUrl && <SentenceClip src={promptVideoUrl} />}
      {contextText && <div className="paper mb-3 rounded-xl border border-moss/25 bg-moss/5 p-3" data-testid="communication-context">
        <p className="mb-1 text-[11px] font-medium text-moss">实际交流</p>
        <p className="whitespace-pre-line text-[14px] leading-relaxed text-ink">{contextText}</p>
      </div>}
      {promptMediaPath && (
        <SignMediaPair videoUrl={promptVideoUrl}>
        <div className="quiz-media-wrap relative mx-auto w-full">
          <span
            className="quiz-tape absolute z-20"
            style={{
              top: -8, left: '50%', transform: 'translateX(-50%) rotate(-4deg)',
              width: 74, height: 16,
              background: 'color-mix(in oklab, var(--color-hazel) 35%, #fff)',
              boxShadow: '0 2px 4px rgba(74,58,44,0.12)', opacity: 0.9,
            }}
            aria-hidden
          />
          <div className="quiz-media-paper paper rounded-[8px]" style={{ transform: 'rotate(-0.45deg)' }}>
            <div className="quiz-media-frame relative w-full rounded-[6px] overflow-hidden bg-oat border border-bark/10">
              <Image
                src={promptMediaPath}
                alt={promptText ?? '手语图'}
                fill
                unoptimized
                className="object-contain"
                sizes="(max-width: 480px) 90vw, 360px"
                priority
                data-testid="question-image"
              />
            </div>
            <div className="quiz-image-count text-center">
              <span className="text-[10px] tracking-[0.2em] uppercase text-bark/50 tabular-nums">
                No. {String(questionIndex + 1).padStart(2, '0')} / {String(totalCount).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>
        </SignMediaPair>
      )}
      {choicesAreImages && feedback?.answerVideoUrl && choices[feedback.correctIndex] && (
        <SignMediaPair videoUrl={feedback.answerVideoUrl}>
          <div className="quiz-media-frame relative w-full overflow-hidden rounded-xl bg-oat">
            <Image src={choices[feedback.correctIndex]} alt="正确手语图示" fill unoptimized sizes="40vw" className="object-contain" />
          </div>
        </SignMediaPair>
      )}

      <div className="quiz-prompt text-center">
        <p className="brush-text text-[18px] text-ink leading-tight">
          {sentence ? promptText : choicesAreImages ? (
            <>找出手语：<span className="text-moss">{promptText}</span></>
          ) : promptMediaPath ? (
            '这是哪一个？'
          ) : (
            <>找出手语：<span className="text-moss">{promptText}</span></>
          )}
        </p>
        <p className="text-[11px] text-bark/55 mt-0.5">
          {sentence ? '选出这句手语的意思' : choicesAreImages ? '从下面 4 张图里选一张' : '轻轻选一片叶子'}
        </p>
      </div>

      {choicesAreImages ? (
        <ul className="quiz-choice-grid grid grid-cols-2 gap-2.5">
          {choices.map((src, i) => (
            <li key={i}>
              <button
                type="button"
                data-testid={`choice-${i}`}
                disabled={locked}
                onClick={(event) => pick(i, event.timeStamp)}
                className={choiceClass(
                  i,
                  'quiz-image-choice w-full paper rounded-[12px] p-1.5 transition-all',
                  'ring-2 ring-moss bg-moss/5',
                  'ring-2 ring-moss bg-moss/10',
                  'ring-2 ring-ochre bg-ochre/5',
                )}
              >
                <div className="quiz-choice-image-frame relative w-full rounded-[8px] overflow-hidden bg-oat">
                  <Image src={src} alt={`选项 ${String.fromCharCode(65 + i)}`} fill unoptimized className="object-contain" sizes="40vw" />
                </div>
                <div className="mt-1 flex items-center justify-center gap-1.5">
                  <span className={cn('flex h-5 w-5 items-center justify-center rounded-full text-[11px] tabular-nums font-medium', feedback?.correctIndex === i ? 'bg-moss text-cream' : feedback?.picked === i && !feedback.isCorrect ? 'bg-ochre text-cream' : 'bg-bark/10 text-bark/70')}>
                    {String.fromCharCode(65 + i)}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="quiz-choice-list grid grid-cols-1 gap-2">
          {choices.map((c, i) => (
            <li key={i}>
              <Button
                variant="ink"
                size="lg"
                className={choiceClass(
                  i,
                  cn('quiz-text-choice w-full justify-start transition-all duration-300', sentence && 'h-auto min-h-12 py-2'),
                  'bg-moss text-cream border-moss shadow-[0_0_0_6px_rgba(95,125,79,0.12)]',
                  'bg-moss/90 text-cream border-moss shadow-[0_0_0_6px_rgba(95,125,79,0.14)]',
                  'bg-ochre/90 text-cream border-ochre shadow-[0_0_0_6px_rgba(183,87,63,0.14)]',
                )}
                onClick={(event) => pick(i, event.timeStamp)}
                disabled={locked}
                data-testid={`choice-${i}`}
              >
                <span className="flex items-center gap-3 w-full">
                  <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] tabular-nums font-medium', feedback?.correctIndex === i ? 'bg-cream/90 text-moss' : feedback?.picked === i && !feedback.isCorrect ? 'bg-cream/90 text-ochre' : 'bg-bark/10 text-bark/70')}>
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="flex-1 text-left text-[14px] leading-tight">{c}</span>
                </span>
              </Button>
            </li>
          ))}
        </ul>
      )}

      {failedPick !== null && <div role="alert" className="rounded-xl border border-ochre/30 p-3 text-[13px] text-ochre">
        答案尚未确认，请重试。
        <Button onClick={() => send(failedPick)} disabled={pending} className="mt-2 w-full">{pending ? '正在重试…' : '重新提交'}</Button>
      </div>}
      {feedback && (
        <div
          data-testid="answer-feedback"
          className={cn(
            'quiz-feedback paper rounded-[12px] p-3 space-y-2 border-2',
            feedback.isCorrect ? 'border-moss/40 bg-moss/5' : 'border-ochre/40 bg-ochre/5',
          )}
        >
          <p className={cn('brush-text text-[15px] leading-tight', feedback.isCorrect ? 'text-moss' : 'text-ochre')}>
            {feedback.isCorrect
              ? sentence ? `✓ 答对了 · ${choices[feedback.correctIndex]}` : '✓ 答对了'
              : `× 答错了，正解是 ${choicesAreImages && feedback.correctIndex >= 0 ? String.fromCharCode(65 + feedback.correctIndex) : choices[feedback.correctIndex] ?? '?'}`}
          </p>
          {feedback.sentence && <p className="text-sm leading-6 text-ink"><strong>这句手语的意思</strong><br />{feedback.sentence.translation}</p>}
          {feedback.explanation && <p className="quiz-feedback-explanation text-[12px] leading-[1.45] text-bark/75">{sentence && <strong>句意解释<br /></strong>}{feedback.explanation}</p>}
          {feedback.sentence && <WordLinks title="复习句中的词语" words={feedback.sentence.words} onWord={setSelectedWord} />}
          {selectedWord && feedback.sentence && <WordStudyModal word={selectedWord} dictionary={feedback.sentence.dictionary} onClose={() => setSelectedWord(null)} />}
          {!!feedback.illustrations?.length && (
            <div className="flex flex-wrap gap-2" aria-label="动作图示">
              {feedback.illustrations.map((item) => (
                <div key={item.url} className="rounded-lg bg-white p-1.5 text-center">
                  <Image src={item.url} alt={item.label} width={110} height={64} unoptimized className="h-16 w-28 object-contain" />
                  <span className="text-[10px] text-bark/65">{item.label}</span>
                </div>
              ))}
            </div>
          )}
          <Button variant="ink" size="lg" onClick={onNext} data-testid="next-question" className="quiz-next-button w-full">
            {feedback.isCorrect ? '下一题 →' : '记住了，继续 →'}
          </Button>
        </div>
      )}
    </div>
  )
}
