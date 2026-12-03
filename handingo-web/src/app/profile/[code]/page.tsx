import { notFound } from 'next/navigation'
import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { Stat, Streak } from '@/components/ui/blocks'
import { TIER_MASCOT, MASCOT_LABEL } from '@/components/forest/Mascot'
import { Avatar } from '@/components/ui/Avatar'
import { getSessionUser } from '@/lib/auth/session'
import { getPublicProfileByCode } from '@/lib/social/service'
import { AddProfileButton } from '@/components/social/AddProfileButton'
import { RemoveFriendButton } from '@/components/social/RemoveFriendButton'
import { getHud, getWeekActivity } from '@/lib/progress/hud'
import { getWeeklyXpByUser } from '@/lib/progress/weekly'
import { cn } from '@/lib/utils'

export default async function ProfilePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const viewer = await getSessionUser()
  const profile = await getPublicProfileByCode(code, viewer?.id ?? null)
  if (!profile) notFound()

  const mascot = TIER_MASCOT[Math.min(Math.max(profile.tier, 1), 7)]
  const isSelf = profile.relation === 'self'
  const isFriend = profile.relation === 'friend'
  // 好友之间：把这一周和累计的数字并排放在一起比一比
  const compare = isFriend && viewer ? await (async () => {
    const [weekly, hud, myWeek, theirWeek] = await Promise.all([
      getWeeklyXpByUser([viewer.id, profile.id]), getHud(viewer.id), getWeekActivity(viewer.id), getWeekActivity(profile.id),
    ])
    return {
      rows: [
        { label: '本周经验', mine: weekly.get(viewer.id) ?? 0, theirs: weekly.get(profile.id) ?? 0, unit: 'XP' },
        { label: '累计经验', mine: hud?.totalXp ?? 0, theirs: profile.totalXp, unit: 'XP' },
        { label: '连胜', mine: hud?.streak ?? 0, theirs: profile.currentStreak, unit: '天' },
      ],
      myWeek, theirWeek,
    }
  })() : null

  return (
    <div className="stack-lg" style={{ paddingTop: 20 }}>
      <div className="profile profile--center rise">
        <Avatar avatar={profile.avatar} className="h-28 w-28" />
        <div>
          <h1 className="profile-name">{profile.nickname}</h1>
          <p className="profile-tier">{MASCOT_LABEL[mascot]} · <span className="num">L{profile.tier}</span></p>
          {profile.bio && <p className="profile-bio" data-testid="profile-bio-text">{profile.bio}</p>}
          <div className="profile-chips">
            <span className="chip chip--static">好友码 <span className="code">{profile.friendCode}</span></span>
          </div>
        </div>
      </div>

      <div className="stats-grid stats-grid--2 rise-2">
        <Stat label="累计 XP" value={profile.totalXp} />
        <Stat label="通关数" value={profile.lessonsClearedTotal} />
        <Stat label="最长连胜" value={profile.bestStreak} unit="天" />
        <Stat label="当前连胜"><Streak days={profile.currentStreak} /></Stat>
      </div>

      {compare && (
        <section className="section rise-3" data-testid="friend-compare">
          <h2 className="section-title">和你比一比</h2>
          <div className="card stack">
            <div className="compare-head"><span>你</span><span>{profile.nickname}</span></div>
            {compare.rows.map((row) => {
              const best = Math.max(1, row.mine, row.theirs)
              return (
                <div key={row.label} className="compare-row">
                  <p className="compare-label">{row.label}</p>
                  <div className="compare-bars">
                    <span className={cn('compare-num num', row.mine >= row.theirs && row.mine > 0 && 'is-ahead')}>{row.mine}</span>
                    <span className="compare-bar compare-bar--mine"><span style={{ width: `${Math.round(row.mine / best * 100)}%` }} /></span>
                    <span className="compare-bar"><span style={{ width: `${Math.round(row.theirs / best * 100)}%` }} /></span>
                    <span className={cn('compare-num num', row.theirs >= row.mine && row.theirs > 0 && 'is-ahead')}>{row.theirs}</span>
                  </div>
                </div>
              )
            })}
            <div className="compare-row">
              <p className="compare-label">这一周哪天学了</p>
              <div className="compare-week" aria-label="这一周哪天学了">
                {compare.myWeek.map((day, i) => (
                  <span key={day.label} className="compare-day">
                    <i className={cn(day.lit && 'is-lit')} />
                    <small>{day.label}</small>
                    <i className={cn('is-theirs', compare.theirWeek[i]?.lit && 'is-lit')} />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="stack rise-3">
        {isSelf ? (
          <Link href="/me/edit" className={buttonClass('primary', 'md', 'btn--block')}>编辑资料</Link>
        ) : isFriend ? (
          <Link href={`/friends/${profile.friendCode}`} className={buttonClass('primary', 'md', 'btn--block')} data-testid="profile-chat"><Riso name="chat" size={20} plain /> 发消息</Link>
        ) : viewer ? (
          <AddProfileButton friendCode={profile.friendCode} />
        ) : (
          <Link href="/login" className={buttonClass('primary', 'md', 'btn--block')}>登录后加为好友</Link>
        )}
        {isFriend && <div className="text-center"><RemoveFriendButton friendCode={profile.friendCode} nickname={profile.nickname} /></div>}
      </div>
    </div>
  )
}
