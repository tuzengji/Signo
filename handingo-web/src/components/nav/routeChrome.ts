import type { RisoName } from '@/components/ui/Riso'

/** 答题时整屏只留题目：不显示顶栏和导航。 */
export function isImmersiveRoute(pathname: string): boolean {
  return (
    (pathname.startsWith('/learn') && !pathname.startsWith('/learn/dialogues/')) ||
    pathname.startsWith('/exam') ||
    pathname.startsWith('/pk/match/') ||
    pathname === '/review' ||
    pathname.startsWith('/friends/')
  )
}

export type Tab = { href: string; label: string; icon: RisoName; match: (path: string) => boolean }

/** 手机底部导航和电脑顶部导航共用的四个入口。「个人」不在这里：点右上角自己的头像进去。 */
export const TABS: Tab[] = [
  {
    href: '/', label: '主线', icon: 'sprout',
    match: (p) => p === '/' || p.startsWith('/learn') || p.startsWith('/exam') || p.startsWith('/sentences'),
  },
  { href: '/pk', label: '知识竞赛', icon: 'trophy', match: (p) => p.startsWith('/pk') || p === '/leaderboard' },
  { href: '/dictionary', label: '词典', icon: 'book', match: (p) => p.startsWith('/dictionary') || p === '/mistakes' || p.startsWith('/wordbook') || p === '/review' },
  { href: '/friends', label: '好友', icon: 'users', match: (p) => p === '/friends' || p.startsWith('/friends/') },
]

/** 个人页和从它进去的几页：这时右上角的头像亮起来。 */
export function isProfileRoute(p: string): boolean {
  return p === '/me' || p.startsWith('/me/') || p === '/badges' || p === '/teams' || p.startsWith('/teams/') || p.startsWith('/profile')
}

export const AUTH_ROUTES = new Set(['/login', '/register'])
