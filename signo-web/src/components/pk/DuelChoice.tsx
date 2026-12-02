'use client'
import Image from '@/components/ui/AppImage'
import { cn } from '@/lib/utils'
import { SignMediaPair } from '@/components/learn/SignMediaPair'

type Props = {
  signId: number
  videoUrl?: string
  choices: string[]
  questionIndex: number
  /** 这道题上已经选错的选项 */
  wrongChoices: number[]
  /** 刚点下去、还在等服务器判定的选项 */
  pending: number | null
  /** 答错后罚停中，还剩几秒；0 表示可以作答 */
  lockSeconds: number
  onPick: (i: number) => void
}

export function DuelChoice({ signId, videoUrl, choices, questionIndex, wrongChoices, pending, lockSeconds, onPick }: Props) {
  const locked = lockSeconds > 0
  return (
    <div className="quiz-body" key={questionIndex}>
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
              data-question-index={questionIndex}
            />
          </div>
        </div>
      </SignMediaPair>
      <ul className="choices">
        {choices.map((c, i) => {
          const wrong = wrongChoices.includes(i)
          return (
            <li key={i}>
              <button
                type="button"
                className={cn('choice', wrong && 'is-wrong', pending === i && 'is-picked', !wrong && (locked || (pending !== null && pending !== i)) && 'is-dim')}
                data-testid={`duel-choice-${i}`}
                disabled={wrong || locked || pending !== null}
                onClick={() => onPick(i)}
              >
                <span className="choice-letter num">{String.fromCharCode(65 + i)}</span>
                <span className="choice-text">{c}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className={cn('duel-lock', locked && 'is-on')} role="status" data-testid="duel-lock">
        {locked && <>答错了，<span className="num">{lockSeconds}</span> 秒后再选</>}
      </p>
    </div>
  )
}

/** 两条跑道：自己和对手各答对了几题。 */
export function DuelHud({ selfName, oppName, selfScore, oppScore, total }: {
  selfName: string; oppName: string; selfScore: number; oppScore: number; total: number
}) {
  return (
    <div className="race">
      <Lane label={selfName} score={selfScore} total={total} testid="duel-score-self" mine />
      <Lane label={oppName} score={oppScore} total={total} testid="duel-score-opponent" />
    </div>
  )
}

function Lane({ label, score, total, testid, mine }: { label: string; score: number; total: number; testid: string; mine?: boolean }) {
  return (
    <div className={cn('race-lane', mine && 'is-mine')}>
      <span className="race-name">{label}</span>
      <span className="meter race-meter" role="progressbar" aria-label={`${label}的进度`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={score}>
        <span className="meter-fill" style={{ width: `${(score / total) * 100}%` }} />
      </span>
      <span className="race-count num" data-testid={testid}>{score}/{total}</span>
    </div>
  )
}
