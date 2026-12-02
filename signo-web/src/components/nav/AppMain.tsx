'use client'

import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { isImmersiveRoute } from './routeChrome'

/** 普通页面是一列内容；答题页占满一屏。个别页面（词库、主线）在电脑上更宽。 */
export function AppMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '/'
  const immersive = isImmersiveRoute(pathname)
  const wide = pathname === '/' || pathname === '/dictionary' || pathname === '/pk' || pathname === '/me' || pathname === '/wordbook'

  return (
    <main className={cn('page', immersive ? 'page--focus' : wide && 'page--wide')}>
      {children}
    </main>
  )
}
