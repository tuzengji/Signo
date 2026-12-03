'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Riso } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'
import { AUTH_ROUTES, isImmersiveRoute, TABS } from './routeChrome'

export function BottomNav({ unread = 0 }: { unread?: number }) {
  const pathname = usePathname() ?? '/'
  if (AUTH_ROUTES.has(pathname) || isImmersiveRoute(pathname)) return null

  return (
    <nav aria-label="底部导航" className="tabbar">
      <div className="tabbar-inner">
        {TABS.map((tab) => {
          const active = tab.match(pathname)
          return (
            <Link key={tab.href} href={tab.href} aria-current={active ? 'page' : undefined} className={cn('tab', active && 'is-on')}>
              <Riso name={tab.icon} size={26} plain={!active} />
              <span>{tab.label}</span>
              {tab.href === '/friends' && unread > 0 && <span className="dot num" data-testid="nav-unread">{unread > 9 ? '9+' : unread}</span>}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
