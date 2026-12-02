'use client'

import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { isImmersiveRoute } from './routeChrome'

export function AppMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '/'
  const immersive = isImmersiveRoute(pathname)

  return (
    <main
      className={cn(
        'relative z-10 flex-1 w-full mx-auto',
        immersive
          ? 'max-w-[430px] px-3 pb-0 min-h-svh max-h-svh overflow-hidden'
          : 'max-w-[520px] px-4 pb-32',
      )}
    >
      {children}
    </main>
  )
}
