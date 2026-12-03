import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { buttonClass } from '@/components/ui/button'
import { PageHead } from '@/components/ui/blocks'
import { getSessionUser } from '@/lib/auth/session'
import { getAllBadges, getUserBadges } from '@/lib/badges/service'
import { BADGE_ART } from '@/lib/badges/art'
import Image from '@/components/ui/AppImage'
import { cn } from '@/lib/utils'

export default async function BadgesPage() {
  const user = await getSessionUser()
  if (!user) redirect('/login')

  const [all, earned] = await Promise.all([
    getAllBadges(),
    getUserBadges(user.id),
  ])
  const earnedSlugs = new Set(earned.map((b) => b.slug))

  return (
    <div className="stack-lg">
      <PageHead title="徽章馆" lead={<>已收 <span className="num">{earned.length} / {all.length}</span> 枚</>} />

      <ul className="badges">
        {all.map((b, i) => {
          const got = earnedSlugs.has(b.slug)
          const art = BADGE_ART[b.slug]
          return (
            <li key={b.id} className={cn('badge', !got && 'is-locked')} style={{ '--d': `${Math.min(i, 12) * 40}ms`, ...(art ? { '--seal': art.seal } : {}) } as CSSProperties}>
              <div className="badge-seal">
                {art ? <Image src={`/art/badges/${b.slug}.svg`} alt="" width={48} height={48} unoptimized /> : <span>{b.emoji}</span>}
              </div>
              <p className="badge-title">{b.title}</p>
              <p className="badge-note">{b.description}</p>
              <span className={cn('tag', got && 'tag--leaf')}>{got ? '已获得' : '未解锁'}</span>
            </li>
          )
        })}
      </ul>

      <Link href="/" className={buttonClass('ink', 'md', 'btn--block')}>回到首页</Link>
    </div>
  )
}
