import Link from 'next/link'
import type { CSSProperties } from 'react'
import { buttonClass } from '@/components/ui/button'
import { PageHead } from '@/components/ui/blocks'
import { Avatar } from '@/components/ui/Avatar'
import { getSessionUser } from '@/lib/auth/session'
import { getWeeklyLeaders } from '@/lib/progress/service'
import { getWeeklyXpByUser } from '@/lib/progress/weekly'
import { listFriends } from '@/lib/social/service'
import { cn } from '@/lib/utils'

const TOP_PLATES = ['var(--color-butter)', 'var(--color-sky)', 'var(--color-peach)']

/** 只看自己和好友：按这一周的经验排。 */
async function friendLeaders(user: { id: string; nickname: string; avatar: string }) {
  const [friends, weekly] = await Promise.all([listFriends(user.id), getWeeklyXpByUser([user.id])])
  return [{ userId: user.id, nickname: user.nickname, avatar: user.avatar, weeklyXp: weekly.get(user.id) ?? 0 },
    ...friends.map((f) => ({ userId: f.id, nickname: f.nickname, avatar: f.avatar, weeklyXp: f.weeklyXp }))]
    .sort((a, b) => b.weeklyXp - a.weeklyXp)
    .map((row, i) => ({ ...row, rank: i + 1 }))
}

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await getSessionUser()
  const friendsOnly = (await searchParams).scope === 'friends' && !!user
  const leaders = friendsOnly ? await friendLeaders(user!) : await getWeeklyLeaders(20)

  return (
    <div className="stack-lg">
      <PageHead title="本周排行" />
      {user && (
        <nav aria-label="排行范围" className="seg" data-testid="rank-scope">
          <Link href="/leaderboard" aria-current={friendsOnly ? undefined : 'page'} className="seg-item">全部</Link>
          <Link href="/leaderboard?scope=friends" aria-current={friendsOnly ? 'page' : undefined} className="seg-item">好友</Link>
        </nav>
      )}

      {leaders.length === 0 ? (
        <div className="empty stack">
          <p>本周还没有人上榜。</p>
          <Link href="/" className={buttonClass('primary', 'md', 'self-center')}>去学一关</Link>
        </div>
      ) : (
        <ol className="ranks">
          {leaders.map((row, i) => {
            const isMe = user?.id === row.userId
            return (
              <li key={row.userId} className={cn('rank', isMe && 'is-me')} style={{ '--d': `${Math.min(i, 12) * 45}ms` } as CSSProperties}>
                <span className={cn('rank-no num', row.rank <= 3 && 'is-top')} style={row.rank <= 3 ? { '--plate': TOP_PLATES[row.rank - 1] } as CSSProperties : undefined}>
                  {row.rank}
                </span>
                <Avatar avatar={row.avatar} className="h-11 w-11" />
                <div className="grow min-w-0">
                  <p className="rank-name">
                    {row.nickname}
                    {isMe && <span className="tag tag--butter ml-2">你</span>}
                  </p>
                </div>
                <p className="rank-score"><span className="num">{row.weeklyXp}</span><small>XP</small></p>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
