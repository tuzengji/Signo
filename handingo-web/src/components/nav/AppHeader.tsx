'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { TierBadge } from '@/components/forest/TierBadge'
import { BrandMark, Riso, Scribble } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'
import { AUTH_ROUTES, isImmersiveRoute, TABS } from './routeChrome'

type HeaderUser = {
  friendCode: string
  tier: number
  avatar: string
} | null

export function AppHeader({ user }: { user: HeaderUser }) {
  const pathname = usePathname() ?? '/'
  if (isImmersiveRoute(pathname)) return null
  const auth = AUTH_ROUTES.has(pathname)

  return (
    <header className="topbar">
      <Link href="/" className="brand" aria-label="手语多林国 Handingo 首页">
        <BrandMark size={38} />
        <span className="brand-name">手语多林国<span className="latin">Handingo</span></span>
      </Link>
      {!auth && (
        <nav className="topnav" aria-label="主导航">
          {TABS.map((tab) => {
            const active = tab.match(pathname)
            return (
              <Link key={tab.href} href={tab.href} aria-current={active ? 'page' : undefined} className={cn(active && 'is-on')}>
                {tab.label}
                <Scribble />
              </Link>
            )
          })}
        </nav>
      )}
      <div className="topbar-end">
        {user ? (
          <Link href={`/profile/${user.friendCode}`} aria-label="我的公开主页" className="tier-link">
            <TierBadge tier={user.tier} avatar={user.avatar} />
          </Link>
        ) : !auth && (
          <Link href="/login" className="text-link">
            进入森林 <Riso name="arrowRight" size={18} plain />
          </Link>
        )}
      </div>
    </header>
  )
}
