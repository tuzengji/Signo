import { redirect } from 'next/navigation'
import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'
import { PageHead, RowLink, Section } from '@/components/ui/blocks'
import { Mascot, TIER_MASCOT, MASCOT_LABEL } from '@/components/forest/Mascot'
import { getSessionUser } from '@/lib/auth/session'
import { listFriends } from '@/lib/social/service'
import { AddFriendForm } from '@/components/social/AddFriendForm'

export default async function FriendsPage() {
  const user = await getSessionUser()
  if (!user) redirect('/login')

  const friends = await listFriends(user.id)

  return (
    <div className="stack-lg">
      <PageHead title="林友" lead="把这片森林分享给信任的人。" />

      <div className="card card--plate card--loose stack rise-2" style={{ '--plate': 'var(--color-butter)' } as React.CSSProperties}>
        <div>
          <p className="field-label">你的好友码</p>
          <p className="code code--lg">{user.friendCode}</p>
          <p className="small muted">让朋友输入这段即可加你</p>
        </div>
        <hr className="rule" />
        <AddFriendForm />
      </div>

      <Section title="你的林友" hint={<span className="num">{friends.length}</span>}>
        {friends.length === 0 ? (
          <div className="empty">
            <Mascot name="firefly" className="h-20 w-20" />
            <p className="mt-2">还没有林友。</p>
            <p className="small">把你的好友码分享给身边的朋友。</p>
          </div>
        ) : (
          <ul className="list">
            {friends.map((f) => {
              const mascot = TIER_MASCOT[Math.min(Math.max(f.tier, 1), 7)]
              return (
                <li key={f.id}>
                  <RowLink href={`/profile/${f.friendCode}`} lead={<Mascot name={mascot} bare className="h-12 w-12" />}
                    title={f.nickname}
                    note={<>{MASCOT_LABEL[mascot]} · <span className="num">L{f.tier}</span> · 本周 <span className="num">{f.weeklyXp}</span> XP</>} />
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      <Link href="/" className={buttonClass('ink', 'md', 'btn--block')}>回到森林</Link>
    </div>
  )
}
