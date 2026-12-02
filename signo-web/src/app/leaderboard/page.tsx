import Link from 'next/link'
import type { CSSProperties } from 'react'
import { buttonClass } from '@/components/ui/button'
import { PageHead } from '@/components/ui/blocks'
import { Mascot, TIER_MASCOT, MASCOT_LABEL } from '@/components/forest/Mascot'
import { getSessionUser } from '@/lib/auth/session'
import { getWeeklyLeaders } from '@/lib/progress/service'
import { cn } from '@/lib/utils'

const TOP_PLATES = ['var(--color-butter)', 'var(--color-sky)', 'var(--color-peach)']

export default async function LeaderboardPage() {
  const [user, leaders] = await Promise.all([
    getSessionUser(),
    getWeeklyLeaders(20),
  ])

  return (
    <div className="stack-lg">
      <PageHead title="本周排行" lead="从本周一 0 点起累计的学习 XP。" />

      {leaders.length === 0 ? (
        <div className="empty stack">
          <p>本周还没人种下第一片叶子。</p>
          <Link href="/" className={buttonClass('primary', 'md', 'self-center')}>去种第一片</Link>
        </div>
      ) : (
        <ol className="ranks">
          {leaders.map((row, i) => {
            const isMe = user?.id === row.userId
            const mascot = TIER_MASCOT[Math.min(Math.max(row.tier, 1), 7)]
            return (
              <li key={row.userId} className={cn('rank', isMe && 'is-me')} style={{ '--d': `${Math.min(i, 12) * 45}ms` } as CSSProperties}>
                <span className={cn('rank-no num', row.rank <= 3 && 'is-top')} style={row.rank <= 3 ? { '--plate': TOP_PLATES[row.rank - 1] } as CSSProperties : undefined}>
                  {row.rank}
                </span>
                <Mascot name={mascot} bare className="h-11 w-11" />
                <div className="grow min-w-0">
                  <p className="rank-name">
                    {row.nickname}
                    {isMe && <span className="tag tag--butter ml-2">你</span>}
                  </p>
                  <p className="small muted">{MASCOT_LABEL[mascot]} · <span className="num">L{row.tier}</span></p>
                </div>
                <p className="rank-score"><span className="num">{row.weeklyXp}</span><small>XP</small></p>
              </li>
            )
          })}
        </ol>
      )}

      <p className="small muted text-center">每周一 0 点重新开始 · 前 5 名升段（W3 开启）</p>
    </div>
  )
}
