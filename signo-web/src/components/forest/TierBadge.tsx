import { cn } from '@/lib/utils'
import { Mascot, TIER_MASCOT, MASCOT_LABEL, type MascotName } from './Mascot'

type Props = {
  tier: number
  className?: string
  compact?: boolean
}

/** 当前段位：小动物、名字和等级 */
export function TierBadge({ tier, className, compact = false }: Props) {
  const safeTier = Math.min(Math.max(tier, 1), 7)
  const name: MascotName = TIER_MASCOT[safeTier]
  return (
    <span className={cn('tier-badge', className)}>
      <Mascot name={name} className="h-8 w-8" bare />
      {!compact && (
        <span className="tier-badge-text">
          <span>{MASCOT_LABEL[name]}</span>
          <span className="num">L{safeTier}</span>
        </span>
      )}
    </span>
  )
}
