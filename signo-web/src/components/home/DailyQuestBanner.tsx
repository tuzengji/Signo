import { LeafCoin } from '@/components/forest/LeafCoin'
import { cn } from '@/lib/utils'

type Props = {
  todayXp: number
  threshold: number
  alreadyClaimed: boolean
  bonusXp: number
  bonusLeaves: number
}

/**
 * 首页每日任务条：显示今日 XP 进度 / 100，或完成状态。
 * 奖励：+20 XP + 50 落叶（一日一次）。
 */
export function DailyQuestBanner({
  todayXp, threshold, alreadyClaimed, bonusXp, bonusLeaves,
}: Props) {
  const pct = Math.min(100, Math.round((todayXp / threshold) * 100))

  if (alreadyClaimed) {
    return (
      <div className="paper rounded-[18px] border border-moss/35 bg-moss/10 px-4 py-3 flex items-center gap-3 overflow-hidden">
        <div className="absolute -right-8 -top-7 h-24 w-24 rounded-full border border-moss/15" aria-hidden />
        <div className="relative z-10 h-10 w-10 rounded-full bg-moss text-cream flex items-center justify-center shrink-0 shadow-[0_8px_16px_-10px_rgba(95,125,79,0.65)]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12 L 10 17 L 19 7" />
          </svg>
        </div>
        <div className="relative z-10 flex-1 min-w-0">
          <div className="text-[14px] text-moss font-semibold">今日任务已完成</div>
        </div>
      </div>
    )
  }

  return (
    <div className="paper rounded-[18px] border border-bark/15 bg-cream/85 px-4 py-3 overflow-hidden">
      <LeafCoin iconOnly size={46} className="absolute -right-2 -top-3 opacity-15 rotate-12" />
      <div className="relative z-10 flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[14px] text-ink font-semibold">
            <LeafCoin iconOnly size={16} />
            <span>今日任务</span>
          </div>
          <div className="mt-1 text-[12px] text-bark/60 leading-snug">
            达到 {threshold} XP → +{bonusXp} XP · +{bonusLeaves} 落叶
          </div>
        </div>
        <span className="shrink-0 tabular-nums text-[13px] font-medium text-bark/70">
          {todayXp} / {threshold}
        </span>
      </div>
      <div className="relative z-10 h-2 rounded-full bg-bark/10 overflow-hidden">
        <div
          className={cn(
            'quest-progress-fill absolute left-0 top-0 bottom-0 rounded-full transition-all duration-700',
            todayXp >= threshold ? 'bg-moss' : 'bg-hazel',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      {todayXp >= threshold && (
        <p className="relative z-10 mt-2 text-[12px] text-moss font-semibold">
          已经到线，下次通关自动领取奖励。
        </p>
      )}
    </div>
  )
}
