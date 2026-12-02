'use client'
import { useEffect, useState } from 'react'
import Image from '@/components/ui/AppImage'
import { cn } from '@/lib/utils'
import { SignMediaPair } from '@/components/learn/SignMediaPair'

type Props = {
  signId: number
  videoUrl?: string
  choices: string[]
  questionIndex: number
  total: number
  deadlineMs: number | null
  picked: number | null
  locked: boolean
  onPick: (i: number) => void
}

export function DuelChoice({
  signId, videoUrl, choices, questionIndex, total, deadlineMs, picked, locked, onPick,
}: Props) {
  return (
    <div className="quiz-body" key={questionIndex}>
      <p className="duel-count">
        第 <span className="num">{questionIndex + 1} / {total}</span> 题
        {deadlineMs !== null && <DeadlineCountdown deadlineMs={deadlineMs} />}
      </p>
      <SignMediaPair videoUrl={videoUrl}>
        <div className="sign-hero">
          <div className="sign-frame">
            <Image
              src={`/api/signs/image/${signId}`}
              alt="手语图"
              fill
              unoptimized
              sizes="(max-width: 480px) 90vw, 420px"
              priority
              data-testid="duel-question"
            />
          </div>
        </div>
      </SignMediaPair>
      <ul className="choices">
        {choices.map((c, i) => (
          <li key={i}>
            <button
              type="button"
              className={cn('choice', picked === i && 'is-picked', locked && picked !== i && 'is-dim')}
              data-testid={`duel-choice-${i}`}
              disabled={locked}
              onClick={() => onPick(i)}
            >
              <span className="choice-letter num">{String.fromCharCode(65 + i)}</span>
              <span className="choice-text">{c}</span>
            </button>
          </li>
        ))}
      </ul>
      {locked && <p className="small muted text-center" role="status">已提交，等对方作答…</p>}
    </div>
  )
}

function DeadlineCountdown({ deadlineMs }: { deadlineMs: number }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const initial = setTimeout(tick, 0)
    const id = setInterval(tick, 100)
    return () => {
      clearTimeout(initial)
      clearInterval(id)
    }
  }, [])
  const remain = now === null ? null : Math.max(0, deadlineMs - now)
  if (remain === null) {
    return (
      <span className="duel-deadline" data-testid="duel-deadline">
        · …
      </span>
    )
  }
  const sec = Math.ceil(remain / 1000)
  return (
    <span className={cn('duel-deadline', sec <= 1 && 'is-urgent')} data-testid="duel-deadline">
      · {sec}s
    </span>
  )
}

export function DuelHud({
  selfName, oppName, selfScore, oppScore,
}: {
  selfName: string; oppName: string; selfScore: number; oppScore: number
}) {
  return (
    <div className="duel-hud">
      <ScoreCol label={selfName} score={selfScore} testid="duel-score-self" mine />
      <span className="latin duel-vs">vs</span>
      <ScoreCol label={oppName} score={oppScore} testid="duel-score-opponent" />
    </div>
  )
}

function ScoreCol({
  label, score, testid, mine,
}: { label: string; score: number; testid: string; mine?: boolean }) {
  return (
    <div className={cn('duel-side', mine && 'is-mine')}>
      <div className="duel-name">{label}</div>
      <div className="duel-score num" data-testid={testid} key={score}>
        {score}
      </div>
    </div>
  )
}
