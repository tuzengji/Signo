'use client'
import Image from '@/components/ui/AppImage'
import { cn } from '@/lib/utils'
import { SignMediaPair } from '@/components/learn/SignMediaPair'

type Props = {
  signId: number
  videoUrl?: string
  /** 视频题：不随时间减分 */
  untimed?: boolean
  choices: string[]
  questionIndex: number
  /** 刚点下去、还在等服务器判定的选项 */
  pending: number | null
  onPick: (i: number) => void
}

export function DuelChoice({ signId, videoUrl, untimed, choices, questionIndex, pending, onPick }: Props) {
  return (
    <div className="quiz-body duel-body" key={questionIndex}>
      {untimed && <p className="tag tag--butter duel-untimed" data-testid="duel-untimed">视频题不计时</p>}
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
        {choices.map((c, i) => (
          <li key={i}>
            <button
              type="button"
              className={cn('choice', pending === i && 'is-picked', pending !== null && pending !== i && 'is-dim')}
              data-testid={`duel-choice-${i}`}
              disabled={pending !== null}
              onClick={() => onPick(i)}
            >
              <span className="choice-letter num">{String.fromCharCode(65 + i)}</span>
              <span className="choice-text">{c}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 两条跑道：进度条是各自答到第几题，右边的数字是各自的得分。 */
export function DuelHud({ selfName, oppName, selfScore, oppScore, selfAnswered, oppAnswered, total, gain }: {
  selfName: string; oppName: string; selfScore: number; oppScore: number
  selfAnswered: number; oppAnswered: number; total: number
  /** 自己刚答完的那一题加了或扣了多少分；key 每题不同，让提示重新弹一次 */
  gain?: { key: number; delta: number } | null
}) {
  return (
    <div className="race">
      <Lane label={selfName} score={selfScore} answered={selfAnswered} total={total} testid="duel-score-self" mine gain={gain} />
      <Lane label={oppName} score={oppScore} answered={oppAnswered} total={total} testid="duel-score-opponent" />
    </div>
  )
}

function Lane({ label, score, answered, total, testid, mine, gain }: {
  label: string; score: number; answered: number; total: number; testid: string; mine?: boolean
  gain?: { key: number; delta: number } | null
}) {
  return (
    <div className={cn('race-lane', mine && 'is-mine')}>
      <span className="race-name">{label}</span>
      <span className="meter race-meter" role="progressbar" aria-label={`${label}答到第几题`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered}
        data-testid={`${testid}-progress`} data-answered={answered}>
        <span className="meter-fill" style={{ width: `${(answered / total) * 100}%` }} />
      </span>
      <span className="race-count">
        {gain && <span key={gain.key} className={cn('race-gain num', gain.delta < 0 && 'is-loss')} data-testid="duel-gain">{gain.delta > 0 ? `+${gain.delta}` : gain.delta}</span>}
        <span className="num" data-testid={testid}>{score}</span><small>分</small>
      </span>
    </div>
  )
}
