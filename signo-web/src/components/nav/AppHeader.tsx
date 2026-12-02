'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { TierBadge } from '@/components/forest/TierBadge'
import { isImmersiveRoute } from './routeChrome'

type HeaderUser = {
  friendCode: string
  tier: number
} | null

export function AppHeader({ user }: { user: HeaderUser }) {
  const pathname = usePathname() ?? '/'
  if (isImmersiveRoute(pathname)) return null

  return (
    <header className="relative z-10 px-5 pt-5 pb-3 flex items-center justify-between">
      <Link href="/" className="brand-mark group">
        <LogoMark />
        <span className="brand-wordmark">
          <span className="brand-title">手诺</span>
          <span className="brand-subtitle">Signo</span>
        </span>
      </Link>
      <nav className="flex items-center gap-3 text-[13px]">
        {user ? (
          <Link href={`/profile/${user.friendCode}`} className="hover:opacity-90 transition-opacity animal-bob">
            <TierBadge tier={user.tier} />
          </Link>
        ) : (
          <Link
            href="/login"
            className="text-[15px] font-medium text-hazel hover:text-ochre transition-colors"
          >
            进入森林 →
          </Link>
        )}
      </nav>
    </header>
  )
}

function LogoMark() {
  return (
    <svg viewBox="0 0 44 44" className="h-10 w-10 shrink-0" aria-hidden>
      <circle cx="22" cy="22" r="19" fill="var(--color-cream)" stroke="var(--color-ink)" strokeWidth="1.45" />
      <path
        d="M9.5 31.8 C14.4 29.6 18.7 30.4 22 32.7 C25.8 35.3 30.5 34.8 34.5 31.5"
        stroke="var(--color-sage)"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
      />
      <path
        d="M22 8.5 C24.6 13.1 29.1 16.5 31.2 21.4 C28.9 21.5 26.8 20.9 25.2 19.7 C27.1 23.3 30.3 26.5 33.1 30.2 C28.6 30.7 24.7 29.8 22 27.5 C19.3 29.8 15.4 30.7 10.9 30.2 C13.7 26.5 16.9 23.3 18.8 19.7 C17.2 20.9 15.1 21.5 12.8 21.4 C14.9 16.5 19.4 13.1 22 8.5 Z"
        fill="var(--color-moss)"
        stroke="var(--color-bark)"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path d="M22 14.4 V35" stroke="var(--color-cream)" strokeWidth="1.45" strokeLinecap="round" opacity="0.86" />
      <path
        d="M15.4 23.2 C17.2 23.5 19.5 22.9 22 21.7 C24.5 22.9 26.8 23.5 28.6 23.2"
        stroke="var(--color-cream)"
        strokeWidth="1.05"
        strokeLinecap="round"
        fill="none"
        opacity="0.74"
      />
      <circle cx="31.5" cy="13.4" r="2.1" fill="var(--color-firefly)" stroke="var(--color-bark)" strokeWidth="0.75" />
    </svg>
  )
}
