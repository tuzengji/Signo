import { Mascot, MASCOT_LABEL, TIER_MASCOT } from '@/components/forest/Mascot'
import { levelProgress } from '@/lib/progress/level'

/** 等级进度：现在是哪只小动物，离下一只还差多少 XP。 */
export function LevelCard({ totalXp }: { totalXp: number }) {
  const progress = levelProgress(totalXp)
  const mascot = TIER_MASCOT[progress.level]
  const next = progress.max ? null : TIER_MASCOT[progress.level + 1]
  return (
    <div className="card level" data-testid="level-card">
      <p className="level-head">
        <span>{MASCOT_LABEL[mascot]} <span className="num">L{progress.level}</span></span>
        <span className="level-next">{next ? <>再攒 <span className="num">{progress.remaining}</span> XP 遇见{MASCOT_LABEL[next]}</> : '已经走到森林最深处'}</span>
      </p>
      <div className="level-row">
        <Mascot name={mascot} bare className="h-10 w-10" />
        <div className="meter meter--sun" role="progressbar" aria-label="等级进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}>
          <span className="meter-fill" style={{ width: `${progress.percent}%` }} />
        </div>
        {next && <Mascot name={next} bare className="h-10 w-10 level-end" />}
      </div>
    </div>
  )
}
