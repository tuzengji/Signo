import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { withBasePath } from '@/lib/basePath'
import './globals.css'
import { getSessionUser } from '@/lib/auth/session'
import { Firefly } from '@/components/forest/Firefly'
import { BottomNav } from '@/components/nav/BottomNav'
import { LightShaft } from '@/components/forest/LightShaft'
import { ForestAmbient } from '@/components/forest/ForestAmbient'
import { AppHeader } from '@/components/nav/AppHeader'
import { AppMain } from '@/components/nav/AppMain'
import { RouteMossGround } from '@/components/nav/RouteMossGround'

export const metadata: Metadata = {
  title: '手诺 · Signo',
  description: '一个温柔安静的手语练习场。',
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser()

  return (
    <html lang="zh-CN" className="h-full antialiased" style={Object.fromEntries(
      ['spring', 'summer', 'autumn', 'winter'].map((season) => [
        `--forest-${season}`, `url("${withBasePath(`/forest-assets/backgrounds/${season}.webp`)}")`,
      ]),
    ) as CSSProperties}>
      <body className="min-h-full flex flex-col relative overflow-x-hidden">
        {/* 林间斜射光柱（左 + 右），柔和脉动 */}
        <LightShaft side="left" delay="0s" />
        <LightShaft side="right" delay="2.5s" />
        <ForestAmbient />

        {/* 角落里的萤火虫 */}
        <Firefly className="fixed top-24 left-3 z-0" period={3.2} />
        <Firefly className="fixed top-44 right-5 z-0" period={4.4} intensity={0.7} />
        <Firefly className="fixed top-80 left-8 z-0" period={5} intensity={0.55} />
        <Firefly className="fixed bottom-40 right-12 z-0" period={3.8} intensity={0.6} />
        <Firefly className="fixed bottom-56 left-6 z-0" period={4.7} intensity={0.5} />

        <AppHeader user={user ? { friendCode: user.friendCode, tier: user.tier } : null} />

        <AppMain>
          {children}
        </AppMain>

        {/* 森林地面（底栏正上方）：苔藓 + 鹅卵石 + 散叶 + 蕨叶 + 蘑菇丛 */}
        <RouteMossGround />

        <BottomNav />
      </body>
    </html>
  )
}
