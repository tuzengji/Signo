import type { CSSProperties } from 'react'
import { Riso } from '@/components/ui/Riso'

type Props = {
  todayXp: number
  threshold: number
  alreadyClaimed: boolean
  bonusXp: number
  bonusLeaves: number
}

/**
 * 首页每日任务：今日 XP 进度，或完成状态。奖励一日一次。
 */
export function DailyQuestBanner({ todayXp, threshold, alreadyClaimed, bonusXp, bonusLeaves }: Props) {
  const pct = Math.min(100, Math.round((todayXp / threshold) * 100))

  if (alreadyClaimed) {
    return (
      <div className="card card--tight card--plate quest quest--done" style={{ '--plate': 'var(--color-leaf)' } as CSSProperties}>
        <Riso name="gift" size={34} />
        <p className="quest-title">今日任务已完成</p>
        <Riso name="check" size={22} plain className="quest-check" />
      </div>
    )
  }

  return (
    <div className="card card--tight card--plate quest" style={{ '--plate': 'var(--color-butter)' } as CSSProperties}>
      <div className="quest-head">
        <Riso name="gift" size={34} />
        <div className="grow">
          <p className="quest-title">今日任务</p>
          <p className="small muted">达到 <span className="num">{threshold}</span> XP，得 +{bonusXp} XP 和 +{bonusLeaves} 落叶</p>
        </div>
        <span className="quest-count num">{todayXp} / {threshold}</span>
      </div>
      <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={threshold} aria-valuenow={Math.min(todayXp, threshold)} aria-label="今日 XP">
        <span className="meter-fill quest-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      {todayXp >= threshold && (
        <p className="small quest-ready">已经到线，下次通关自动领取奖励。</p>
      )}
    </div>
  )
}
