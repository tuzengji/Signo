import Link from 'next/link'
import { Riso } from '@/components/ui/Riso'
import { PageHead, Section } from '@/components/ui/blocks'
import { Mascot, TIER_MASCOT } from '@/components/forest/Mascot'
import { RoomEntry } from '@/components/pk/RoomEntry'
import { getSessionUser } from '@/lib/auth/session'
import { getRecentMatches } from '@/lib/pk/service'
import { getPkDailyCount, PK_REWARDS } from '@/lib/pk/awardXp'
import { ActivityPanel } from '@/components/pk/ActivityPanel'
import { pkDifficulty } from '@/lib/pk/difficulty'
import { cn } from '@/lib/utils'

export default async function PkHub() {
  const user = await getSessionUser()

  const [recent, dailyCount] = await Promise.all([
    user ? getRecentMatches(user.id, 8) : Promise.resolve([]),
    user ? getPkDailyCount(user.id) : Promise.resolve(0),
  ])

  return (
    <div className="stack-lg">
      <PageHead title="手语知识竞赛"
        action={<Link href="/leaderboard" className="text-link shrink-0"><Riso name="crown" size={22} /> 本周排行</Link>} />

      <section className="duel-hub">
        <div className="duel-hub-main">
          <span className="tag tag--leaf">联机对战</span>
          <h2 className="setup-title">进同一个房间，比谁答得快</h2>
          {user ? <RoomEntry /> : <p className="muted">联机对战请先 <Link href="/login" className="text-link">登录</Link>。</p>}
        </div>
        {user && <>
            <div className="duel-hub-side stack-lg">
              <div className="notice">
                <div className="quota">
                  <span>今日已计入 XP 的 PK 次数</span>
                  <span className="num">{Math.min(dailyCount, PK_REWARDS.DAILY_CAP)} / {PK_REWARDS.DAILY_CAP}</span>
                </div>
              </div>

              <Section title="最近战绩">
                {recent.length === 0 ? (
                  <p className="empty">还没有对战记录。</p>
                ) : (
                  <ul className="ranks">
                    {recent.map((m) => {
                      const isWin = m.winnerId === user.id
                      const isDraw = m.winnerId === null && (m.endedReason === 'finished' || m.endedReason === 'timeout')
                      const tag = m.endedReason === 'interrupted' ? '中断' : isDraw ? '平' : isWin ? '胜' : '负'
                      const opp = m.opponent
                      const oppMascot = opp ? TIER_MASCOT[Math.min(Math.max(opp.tier, 1), 7)] : 'firefly'
                      return (
                        <li key={m.id} className="rank">
                          <Mascot name={oppMascot} bare className="h-10 w-10" />
                          <div className="grow min-w-0">
                            <p className="rank-name">{opp?.nickname ?? '未知对手'}</p>
                            <p className="small muted">
                              {m.theme}{m.difficulty ? ` · ${pkDifficulty(m.difficulty).label}` : ''}
                            </p>
                          </div>
                          <div className="rank-score">
                            <p><span className={cn('tag', isWin ? 'tag--leaf' : isDraw ? '' : 'tag--heart')}>{tag}</span> <span className="num">{m.selfScore}:{m.oppScore}</span></p>
                            {m.selfXp > 0 && <p className="small" style={{ color: 'var(--color-leaf-deep)' }}>+{m.selfXp} XP</p>}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Section>
            </div>
        </>}
      </section>

      <hr className="rule" />

      <ActivityPanel />
    </div>
  )
}
