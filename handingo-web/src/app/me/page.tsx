import { redirect } from 'next/navigation'
import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { LogoutButton } from '@/components/auth/LogoutButton'
import { RowLink, Section, Stat, Streak } from '@/components/ui/blocks'
import { TIER_MASCOT, MASCOT_LABEL } from '@/components/forest/Mascot'
import { Avatar } from '@/components/ui/Avatar'
import { getMyProfile } from '@/lib/profile/service'
import { getHud } from '@/lib/progress/hud'
import { LevelCard } from '@/components/home/LevelCard'
import { SoundSwitch } from '@/components/ui/SoundSwitch'
import { getSessionUser } from '@/lib/auth/session'
import { readPassport } from '@/lib/auth/passport'
import { getUserProgress } from '@/lib/progress/service'
import { listFriends } from '@/lib/social/service'
import { listMyTeams } from '@/lib/teams/service'

export default async function MePage() {
  const user = await getSessionUser()
  if (!user) redirect('/login')

  const [progress, friends, teams, passport, profile, hud] = await Promise.all([
    getUserProgress(user.id),
    listFriends(user.id),
    listMyTeams(user.id),
    readPassport().catch(() => null),
    getMyProfile(user.id),
    getHud(user.id),
  ])

  const mascot = TIER_MASCOT[Math.min(Math.max(user.tier, 1), 7)]

  return (
    <div className="me">
      <div className="me-aside stack rise">
        <div className="profile">
          <Avatar avatar={user.avatar} className="h-24 w-24" />
          <div className="min-w-0">
            <h1 className="profile-name" data-testid="me-nickname">{user.nickname}</h1>
            <p className="profile-tier">{MASCOT_LABEL[mascot]} · <span className="num">L{user.tier}</span></p>
          </div>
        </div>
        {profile?.bio && <p className="profile-bio" data-testid="me-bio">{profile.bio}</p>}
        <Link href="/me/edit" className="text-link profile-edit-link" data-testid="me-edit"><Riso name="pencil" size={16} plain /> 编辑资料</Link>
        <div className="profile-chips">
          <span className="chip chip--static">好友码 <span className="code">{user.friendCode}</span></span>
          <span className="chip chip--static"><Riso name="leaf" size={18} /> <span className="num">{progress.leaves}</span> 落叶</span>
        </div>
        <LevelCard totalXp={progress.totalXp} />
        <div className="stats-grid">
          <Stat label="今日" value={`+${progress.todayXp}`} unit="XP" accent />
          <Stat label="累计" value={progress.totalXp} unit="XP" />
          <Stat label="本周" value={progress.weeklyXp} unit="XP" />
          <Stat label="连胜"><Streak days={hud?.streak ?? 0} /></Stat>
          <Stat label="最长" value={progress.bestStreak} unit="天" />
          <Stat label="通关" value={progress.lessonsClearedTotal} unit="次" />
        </div>
      </div>

      <div className="me-main stack-lg rise-2">
        <Section title="练习">
          <ul className="list">
            <li><RowLink href="/dictionary" icon="book" title="手语词库" testId="me-dictionary-link" /></li>
            <li><RowLink href="/mistakes" icon="notebook" title="错题本" testId="me-mistakes-link" /></li>
            <li><RowLink href="/review" icon="sprout" title="今日复习" testId="me-review-link" /></li>
            <li><RowLink href="/badges" icon="medal" title="徽章馆" /></li>
          </ul>
        </Section>

        <Section title="设置">
          <div className="card card--tight setting">
            <Riso name="sound" size={30} />
            <p className="row-title grow">音效和震动</p>
            <SoundSwitch />
          </div>
        </Section>

        <Section title="团队协作" hint={`${teams.length} 支`} href="/teams" hrefLabel="管理团队">
          {teams.length === 0 ? (
            <div className="empty stack">
              <p>还没有队伍。</p>
              <Link href="/teams/new" className={buttonClass('primary', 'sm', 'self-center')}>创建第一个队伍</Link>
            </div>
          ) : (
            <ul className="list">
              {teams.slice(0, 2).map((t) => (
                <li key={t.id}>
                  <RowLink href={`/teams/${t.id}`} icon="users" title={t.name}
                    end={t.bonusSettledToday
                      ? <span className="tag tag--leaf">今日已达成</span>
                      : <span className="tag"><span className="num">{t.todayCompletedCount}/{t.memberCount}</span></span>} />
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="林友" hint={`已加 ${friends.length}`} href="/friends" hrefLabel="管理林友">
          {friends.length === 0 ? (
            <p className="empty">还没有林友。</p>
          ) : (
            <ul className="list">
              {friends.slice(0, 3).map((f) => {
                return (
                  <li key={f.id}>
                    <RowLink href={`/profile/${f.friendCode}`} lead={<Avatar avatar={f.avatar} className="h-11 w-11" />}
                      title={f.nickname} note={<>本周 <span className="num">{f.weeklyXp}</span> XP</>} />
                  </li>
                )
              })}
            </ul>
          )}
        </Section>
      </div>

      <div className="me-foot rise-3">
        <Link href={`/profile/${user.friendCode}`} className={buttonClass('ink', 'md', 'btn--block')}>公开主页</Link>
        <LogoutButton />
        <p className="me-pass">
          <span>{passport?.phoneMasked ? <>通行证 <span className="num">{passport.phoneMasked}</span></> : '手语分社统一通行证'}</span>
          <a href="/auth/" className="text-link">管理通行证</a>
        </p>
      </div>
    </div>
  )
}
