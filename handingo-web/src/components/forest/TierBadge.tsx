import { cn } from '@/lib/utils'
import { Avatar } from '@/components/ui/Avatar'
import { Mascot, TIER_MASCOT, MASCOT_LABEL, type MascotName } from './Mascot'

type Props = {
  tier: number
  /** 给了就显示这个人的头像，不给显示段位的小动物 */
  avatar?: string
  className?: string
  compact?: boolean
}

/** 当前段位：小动物、名字和等级 */
export function TierBadge({ tier, avatar, className, compact = false }: Props) {
  const safeTier = Math.min(Math.max(tier, 1), 7)
  const name: MascotName = TIER_MASCOT[safeTier]
  return (
    <span className={cn('tier-badge', className)}>
      {avatar ? <Avatar avatar={avatar} className="h-8 w-8" /> : <Mascot name={name} className="h-8 w-8" bare />}
      {!compact && (
        <span className="tier-badge-text">
          <span>{MASCOT_LABEL[name]}</span>
          <span className="num">L{safeTier}</span>
        </span>
      )}
    </span>
  )
}
