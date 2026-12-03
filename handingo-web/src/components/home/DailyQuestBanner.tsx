import { Riso } from '@/components/ui/Riso'

type Props = {
  todayXp: number
  threshold: number
  alreadyClaimed: boolean
  bonusXp: number
  bonusLeaves: number
}

/** 首页的每日任务：今天的 XP 攒到线，宝箱就开。奖励一天一次。 */
export function DailyQuestBanner({ todayXp, threshold, alreadyClaimed, bonusXp, bonusLeaves }: Props) {
  const pct = Math.min(100, Math.round((todayXp / threshold) * 100))

  if (alreadyClaimed) {
    return (
      <div className="card card--tight card--plate quest quest--done">
        <Riso name="chestOpen" size={40} className="quest-chest" />
        <p className="quest-title">今日宝箱已开</p>
        <Riso name="check" size={22} plain className="quest-check" />
      </div>
    )
  }

  return (
    <div className="card card--tight card--plate quest">
      <div className="quest-head">
        <Riso name="chest" size={40} className="quest-chest" />
        <div className="grow">
          <p className="quest-title">今日宝箱</p>
          <p className="quest-reward">+{bonusXp} XP · +{bonusLeaves} 落叶</p>
        </div>
        <span className="quest-count num">{Math.min(todayXp, threshold)}/{threshold}</span>
      </div>
      <div className="meter meter--sun" role="progressbar" aria-valuemin={0} aria-valuemax={threshold} aria-valuenow={Math.min(todayXp, threshold)} aria-label="今日 XP">
        <span className="meter-fill quest-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      {todayXp >= threshold && (
        <p className="small quest-ready">下次通关时开箱</p>
      )}
    </div>
  )
}
