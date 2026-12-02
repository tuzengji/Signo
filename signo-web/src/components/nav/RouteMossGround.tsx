'use client'

import { usePathname } from 'next/navigation'
import { MossGround } from '@/components/forest/MossGround'
import { isImmersiveRoute } from './routeChrome'

export function RouteMossGround() {
  const pathname = usePathname() ?? '/'
  if (isImmersiveRoute(pathname)) return null

  return (
    <div className="fixed bottom-[78px] left-0 right-0 z-[5] pointer-events-none px-2">
      <div className="max-w-[520px] mx-auto">
        <MossGround />
      </div>
    </div>
  )
}
