'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { TierBadge } from '@/components/forest/TierBadge'
import { BrandMark, Riso } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'
import { AUTH_ROUTES, isImmersiveRoute, isProfileRoute, TABS } from './routeChrome'

type HeaderUser = {
  friendCode: string
  tier: number
  avatar: string
} | null

type HeaderHud = { streak: number; streakLit: boolean; leaves: number } | null

export function AppHeader({ user, hud = null, unread = 0 }: { user: HeaderUser; hud?: HeaderHud; unread?: number }) {
  const pathname = usePathname() ?? '/'
  if (isImmersiveRoute(pathname)) return null
  const auth = AUTH_ROUTES.has(pathname)
  const profile = isProfileRoute(pathname)

  return (
    <header className={cn('topbar', user && 'topbar--user')}>
      <Link href="/" className="brand" aria-label="手语多邻国 Handingo 首页">
        <BrandMark size={40} />
        <span className="brand-name">手语多邻国<span className="latin">Handingo</span></span>
      </Link>
      {!auth && (
        <nav className="topnav" aria-label="主导航">
          {TABS.map((tab) => {
            const active = tab.match(pathname)
            return (
              <Link key={tab.href} href={tab.href} aria-current={active ? 'page' : undefined} className={cn(active && 'is-on')}>
                {tab.label}
              </Link>
            )
          })}
        </nav>
      )}
      <div className="topbar-end">
        {user ? (
          <>
            {hud && (
              <Link href="/me" className="hud" aria-label={`连胜 ${hud.streak} 天，落叶 ${hud.leaves} 片`} data-testid="hud">
                <span className={cn('hud-item hud-item--streak', !hud.streakLit && 'is-cold')}><Riso name="flame" size={24} plain={!hud.streakLit} /><span className="num">{hud.streak}</span></span>
                <span className="hud-item hud-item--leaves"><Riso name="leaf" size={22} /><span className="num">{hud.leaves}</span></span>
              </Link>
            )}
            <Link href="/me" aria-label="个人" aria-current={profile ? 'page' : undefined} className={cn('tier-link', profile && 'is-on')} data-testid="me-link">
              <TierBadge tier={user.tier} avatar={user.avatar} />
              {/* 好友发来的新消息：头像上一个小红点，点头像进个人页，再进好友 */}
              {unread > 0 && <span className="dot num" data-testid="me-unread">{unread > 9 ? '9+' : unread}</span>}
            </Link>
          </>
        ) : !auth && (
          <Link href="/login" className="text-link">
            登录 <Riso name="arrowRight" size={18} plain />
          </Link>
        )}
      </div>
    </header>
  )
}
