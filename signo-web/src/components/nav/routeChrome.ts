import type { RisoName } from '@/components/ui/Riso'

/** 答题时整屏只留题目：不显示顶栏和导航。 */
export function isImmersiveRoute(pathname: string): boolean {
  return (
    (pathname.startsWith('/learn') && !pathname.startsWith('/learn/dialogues/')) ||
    pathname.startsWith('/exam') ||
    pathname.startsWith('/pk/match/') ||
    pathname === '/review'
  )
}

export type Tab = { href: string; label: string; icon: RisoName; match: (path: string) => boolean }

/** 手机底部导航和电脑顶部导航共用的四个入口。 */
export const TABS: Tab[] = [
  {
    href: '/', label: '主线', icon: 'sprout',
    match: (p) => p === '/' || p.startsWith('/dictionary') || p.startsWith('/learn') || p.startsWith('/exam') || p.startsWith('/sentences'),
  },
  { href: '/pk', label: '知识竞赛', icon: 'trophy', match: (p) => p.startsWith('/pk') || p === '/leaderboard' },
  { href: '/wordbook', label: '词语本', icon: 'notebook', match: (p) => p.startsWith('/wordbook') || p === '/mistakes' || p === '/review' },
  {
    href: '/me', label: '个人', icon: 'user',
    match: (p) => p === '/me' || p === '/badges' || p === '/friends' || p === '/teams' || p.startsWith('/teams/') || p.startsWith('/profile'),
  },
]

export const AUTH_ROUTES = new Set(['/login', '/register'])
