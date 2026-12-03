import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button, buttonClass } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { Stat, Streak } from '@/components/ui/blocks'
import { TIER_MASCOT, MASCOT_LABEL } from '@/components/forest/Mascot'
import { Avatar } from '@/components/ui/Avatar'
import { getSessionUser } from '@/lib/auth/session'
import { getPublicProfileByCode } from '@/lib/social/service'
import { AddProfileButton } from '@/components/social/AddProfileButton'

export default async function ProfilePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const viewer = await getSessionUser()
  const profile = await getPublicProfileByCode(code, viewer?.id ?? null)
  if (!profile) notFound()

  const mascot = TIER_MASCOT[Math.min(Math.max(profile.tier, 1), 7)]
  const isSelf = profile.relation === 'self'
  const isFriend = profile.relation === 'friend'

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

      <div className="btn-row rise-3">
        <div className="grow">
          {isSelf ? (
            <Link href="/me/edit" className={buttonClass('primary', 'md', 'btn--block')}>编辑资料</Link>
          ) : isFriend ? (
            <Button variant="ink" className="btn--block" disabled><Riso name="check" size={18} plain /> 已是林友</Button>
          ) : viewer ? (
            <AddProfileButton friendCode={profile.friendCode} />
          ) : (
            <Link href="/login" className={buttonClass('primary', 'md', 'btn--block')}>登录后加为林友</Link>
          )}
        </div>
        <Link href="/" className={buttonClass('ink')}>回森林</Link>
      </div>
    </div>
  )
}
