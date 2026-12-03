import { unreadTotal } from '@/lib/social/chat'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { getSessionUser } from '@/lib/auth/session'
import { getHud } from '@/lib/progress/hud'
import { BottomNav } from '@/components/nav/BottomNav'
import { AppHeader } from '@/components/nav/AppHeader'
import { AppMain } from '@/components/nav/AppMain'

export const metadata: Metadata = {
  title: '手语多邻国 · Handingo',
  description: '每天几分钟，一关一关学手语。',
  // 苹果手机「添加到主屏幕」后：全屏打开，桌面上的名字用中文名
  appleWebApp: { capable: true, title: '手语多邻国', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fffdf8',
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser()
  const [hud, unread] = user ? await Promise.all([getHud(user.id), unreadTotal(user.id)]) : [null, 0]

  return (
    <html lang="zh-CN">
      <body>
        <div className="app">
          <AppHeader user={user ? { friendCode: user.friendCode, tier: user.tier, avatar: user.avatar } : null}
            hud={hud ? { streak: hud.streak, streakLit: hud.streakLit, leaves: hud.leaves } : null} unread={unread} />
          <AppMain>{children}</AppMain>
          <BottomNav unread={unread} />
        </div>
      </body>
    </html>
  )
}
