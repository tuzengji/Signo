import type { FullConfig } from '@playwright/test'

/* 开发服务第一次编译某个路由时，会让已经打开的页面整页重载，页面里的状态（比如正在房间里等对手）
 * 就丢了。所以在跑用例之前把用到的页面和接口都请求一遍，让它们先编译好。只管触发编译，不看结果。 */
const GET = [
  '/', '/login', '/register', '/me', '/me/edit', '/profile/WARMUP', '/friends', '/pk', '/pk/room/0000', '/pk/match/warm-up', '/learn/warm-up',
  '/api/learn/lesson/warm-up', '/api/test/lesson-answers?lessonId=warm-up',
  '/api/pk/room/0000/events', '/api/pk/who',
  '/api/pk/match/warm-up/state', '/api/pk/match/warm-up/events', '/api/pk/match/warm-up/answer-key',
]
const POST = [
  '/api/auth/passport', '/api/auth/logout', '/api/learn/grade-question', '/api/learn/clear-lesson',
  '/api/friends/add', '/api/pk/room', '/api/pk/room/0000', '/api/pk/room/0000/start', '/api/pk/match/warm-up/answer',
  '/api/pk/match/warm-up/quit',
]

export default async function warmUp(config: FullConfig) {
  const base = config.projects[0]?.use.baseURL ?? 'http://localhost:3000'
  const hit = (path: string, method: 'GET' | 'POST') =>
    fetch(base + path, {
      method,
      redirect: 'manual',
      signal: AbortSignal.timeout(90_000),
      ...(method === 'POST' ? { headers: { 'Content-Type': 'application/json' }, body: '{}' } : {}),
    }).then((res) => res.body?.cancel(), () => {})
  for (const path of GET) await hit(path, 'GET')
  for (const path of POST) await hit(path, 'POST')
}
