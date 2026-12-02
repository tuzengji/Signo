import { Riso } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'
import type { WeekDay } from '@/lib/progress/hud'

/** 连胜：一团火、连着几天，和这一周的七个格子。今天还没学的话，今天那一格是虚线，火是灰的。 */
export function StreakCard({ streak, lit, week }: { streak: number; lit: boolean; week: WeekDay[] }) {
  return (
    <div className={cn('card card--plate streak-card', !lit && 'is-cold')} data-testid="streak-card">
      <div className="streak-top">
        <Riso name="flame" size={44} plain={!lit} />
        <div>
          <p><span className="num streak-days">{streak}</span> <span className="streak-label">天连胜</span></p>
          <p className="streak-label">{lit ? '今天的火点着了' : streak > 0 ? '今天学一关，火就不灭' : '学一关，点起第一团火'}</p>
        </div>
      </div>
      <ol className="week" aria-label="这一周">
        {week.map((day) => (
          <li key={day.label} className={cn(day.lit && 'is-lit', day.today && 'is-today')} aria-label={`周${day.label}${day.lit ? '学过' : '没学'}`}>
            <span className="week-dot"><Riso name="check" size={16} plain /></span>
            {day.label}
          </li>
        ))}
      </ol>
    </div>
  )
}
