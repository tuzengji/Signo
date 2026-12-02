import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'
import { PageHead, RowLink, Section } from '@/components/ui/blocks'
import { Mascot, TIER_MASCOT, MASCOT_LABEL } from '@/components/forest/Mascot'
import { getSessionUser } from '@/lib/auth/session'
import { getTeam } from '@/lib/teams/service'
import { InviteForm } from '@/components/teams/InviteForm'
import { LeaveTeamButton } from '@/components/teams/LeaveTeamButton'

export default async function TeamDetailPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const team = await getTeam(id, user.id)
  if (!team) notFound()

  const canInvite = team.isMember && team.memberCount < 4
  const allComplete = team.members.every((m) => m.completedDailyQuestToday)
  const bonusDisplay =
    team.bonusSettledToday && team.todayBonusBps != null
      ? `今日 +${team.todayBonusBps / 100}% 已发放`
      : team.bonusBps == null
        ? '未满 2 人，无加成'
        : allComplete
          ? `即将结算 +${team.bonusBps / 100}%`
          : `等待 ${team.memberCount - team.members.filter((m) => m.completedDailyQuestToday).length} 位伙伴完成每日任务`

  return (
    <div className="stack-lg">
      <PageHead title={team.name}
        lead={<><span className="num">{team.memberCount} / 4</span> 人{team.isOwner && <span className="tag tag--butter ml-2">队长</span>}</>}
        action={<span className={team.bonusBps == null ? 'tag' : 'tag tag--leaf'}>{team.bonusBps == null ? '待满员' : `+${team.bonusBps / 100}% 加成`}</span>} />

      <p className={team.bonusSettledToday && team.todayBonusBps != null ? 'notice notice--good' : 'notice'}>{bonusDisplay}</p>

      <Section title="成员">
        <ul className="list">
          {team.members.map((m) => {
            const mas = TIER_MASCOT[Math.min(Math.max(m.tier, 1), 7)]
            return (
              <li key={m.userId}>
                <RowLink href={`/profile/${m.friendCode}`} lead={<Mascot name={mas} bare className="h-11 w-11" />}
                  title={<>
                    {m.nickname}
                    {team.ownerId === m.userId && <span className="tag tag--butter ml-2">队长</span>}
                    {m.userId === user.id && <span className="tag ml-2">你</span>}
                  </>}
                  note={<>{MASCOT_LABEL[mas]} · <span className="num">L{m.tier}</span></>}
                  end={<span className={m.completedDailyQuestToday ? 'tag tag--leaf' : 'tag'}>{m.completedDailyQuestToday ? '今日已完成' : '待完成'}</span>} />
              </li>
            )
          })}
        </ul>
      </Section>

      {canInvite && (
        <Section title="邀请林友">
          <InviteForm teamId={team.id} />
          {team.pendingInvites.length > 0 && (
            <div>
              <p className="field-label">待响应</p>
              <ul className="pending">
                {team.pendingInvites.map((pi) => (
                  <li key={pi.id}>
                    <span>{pi.inviteeNickname}</span>
                    <span className="code muted">{pi.inviteeFriendCode}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      )}

      <hr className="rule" />
      {team.isMember && <LeaveTeamButton teamId={team.id} isOwner={team.isOwner} />}
      <Link href="/teams" className={buttonClass('ink', 'md', 'btn--block')}>回到队伍列表</Link>
    </div>
  )
}
