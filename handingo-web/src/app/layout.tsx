import type { Metadata, Viewport } from 'next'
import './globals.css'
import { getSessionUser } from '@/lib/auth/session'
import { BottomNav } from '@/components/nav/BottomNav'
import { AppHeader } from '@/components/nav/AppHeader'
import { AppMain } from '@/components/nav/AppMain'

export const metadata: Metadata = {
  title: '手语多林国 · Handingo',
  description: '一个温柔安静的手语练习场。',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fffdfa',
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser()

  return (
    <html lang="zh-CN">
      <body>
        <div className="app">
          <AppHeader user={user ? { friendCode: user.friendCode, tier: user.tier, avatar: user.avatar } : null} />
          <AppMain>{children}</AppMain>
          <BottomNav />
        </div>
      </body>
    </html>
  )
}
