import Link from 'next/link'
import { Riso } from '@/components/ui/Riso'
import { PageHead, Section } from '@/components/ui/blocks'
import { Mascot, TIER_MASCOT, MASCOT_LABEL } from '@/components/forest/Mascot'
import { ChallengePanel } from '@/components/pk/ChallengePanel'
import { InviteInbox } from '@/components/pk/InviteInbox'
import { getSessionUser } from '@/lib/auth/session'
import { listFriends } from '@/lib/social/service'
import { getRecentMatches } from '@/lib/pk/service'
import { getPkDailyCount, PK_REWARDS } from '@/lib/pk/awardXp'
import { ActivityPanel } from '@/components/pk/ActivityPanel'
import { pkDifficulty } from '@/lib/pk/difficulty'
import { cn } from '@/lib/utils'

export default async function PkHub() {
  const user = await getSessionUser()

  const [friends, recent, dailyCount] = await Promise.all([
    user ? listFriends(user.id) : Promise.resolve([]),
    user ? getRecentMatches(user.id, 8) : Promise.resolve([]),
    user ? getPkDailyCount(user.id) : Promise.resolve(0),
  ])

  return (
    <div className="stack-lg">
      <PageHead title="手语知识竞赛" lead="认识一个新词，多一份交流的可能。和身边的伙伴一起玩。"
        action={<Link href="/leaderboard" className="text-link shrink-0"><Riso name="crown" size={22} /> 本周排行</Link>} />

      <ActivityPanel />

      <details className="fold-big">
        <summary>各用一台设备？打开好友对战 <Riso name="chevronDown" size={20} plain className="unit-caret" /></summary>
        <div className="fold-body duel-hub">
          {!user ? <p className="muted">现场活动可以直接开始。好友对战请先 <Link href="/login" className="text-link">登录账号</Link>。</p> : <>
            <div className="duel-hub-main stack-lg">
              <InviteInbox />
              <Section title="发起挑战">
                <ChallengePanel
                  friends={friends.map((f) => ({
                    id: f.id, nickname: f.nickname, friendCode: f.friendCode, tier: f.tier,
                  }))}
                />
              </Section>
            </div>

            <div className="duel-hub-side stack-lg">
              <div className="notice">
                <div className="quota">
                  <span>今日已计入 XP 的 PK 次数</span>
                  <span className="num">{Math.min(dailyCount, PK_REWARDS.DAILY_CAP)} / {PK_REWARDS.DAILY_CAP}</span>
                </div>
                <p className="small muted">
                  胜 +{PK_REWARDS.WIN_XP} XP · 负 +{PK_REWARDS.LOSE_XP} XP · 平 +{PK_REWARDS.DRAW_XP} XP；超过 3 次仅记战绩。
                </p>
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
                              {m.theme} · {m.difficulty ? pkDifficulty(m.difficulty).label : '原有题组'} · {MASCOT_LABEL[oppMascot]}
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
        </div>
      </details>
    </div>
  )
}
