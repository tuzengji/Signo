import { redirect } from 'next/navigation'
import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { PageHead, RowLink, Section } from '@/components/ui/blocks'
import { Mascot } from '@/components/forest/Mascot'
import { Avatar } from '@/components/ui/Avatar'
import { getSessionUser } from '@/lib/auth/session'
import { listMyTeams, pendingInvitesForUser } from '@/lib/teams/service'
import { teamBonusBps } from '@/lib/teams/bonus'
import { RespondInviteButtons } from '@/components/teams/RespondInviteButtons'

export default async function TeamsPage() {
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const [teams, invites] = await Promise.all([
    listMyTeams(user.id),
    pendingInvitesForUser(user.id),
  ])

  return (
    <div className="stack-lg">
      <PageHead title="团队协作" lead="全队当天都完成每日任务，全员 XP 加成。"
        action={<Link href="/teams/new" className={buttonClass('primary', 'md', 'shrink-0')}><Riso name="plus" size={18} plain /> 新建</Link>} />

      {invites.length > 0 && (
        <Section title="收到的邀请" hint={<span className="num">{invites.length}</span>}>
          <ul className="list">
            {invites.map((iv) => (
              <li key={iv.id} className="card card--tight card--plate invite-card" style={{ '--plate': 'var(--color-butter)' } as React.CSSProperties}>
                <Avatar avatar={iv.inviterAvatar} className="h-11 w-11" />
                <div className="grow min-w-0">
                  <p className="row-title">{iv.inviterNickname} 邀你加入</p>
                  <p className="row-note">《{iv.teamName}》 · 当前 {iv.currentMemberCount} 人</p>
                </div>
                <RespondInviteButtons inviteId={iv.id} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="我的队伍" hint={<span className="num">{teams.length}</span>}>
        {teams.length === 0 ? (
          <div className="empty stack">
            <Mascot name="squirrel" className="h-20 w-20 self-center" />
            <p>还没组队。拉几个林友，全员每日任务达成有加成。</p>
            <Link href="/teams/new" className={buttonClass('primary', 'md', 'self-center')}>创建第一个队伍</Link>
          </div>
        ) : (
          <ul className="list">
            {teams.map((t) => {
              const bps = teamBonusBps(t.memberCount)
              const full = t.memberCount === 4
              return (
                <li key={t.id}>
                  <RowLink href={`/teams/${t.id}`} icon="users" title={t.name}
                    note={<>今日完成 <span className="num">{t.todayCompletedCount} / {t.memberCount}</span> · {t.bonusSettledToday ? '今日已结算' : '进行中'}</>}
                    end={<span className="row-tags">
                      <span className={bps == null ? 'tag' : 'tag tag--leaf'}>{bps == null ? '未满 2 人' : `+${bps / 100}%`}</span>
                      {full && <span className="tag tag--butter">满员</span>}
                    </span>} />
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      <Link href="/me" className={buttonClass('ink', 'md', 'btn--block')}>回到个人</Link>
    </div>
  )
}
