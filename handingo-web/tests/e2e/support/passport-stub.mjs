// 端到端测试用：通行证的替身，同时充当同域入口。
//
// 线上的手语多林国和手语分社统一通行证在同一个域名下（/Handingo/ 与 /auth/）。测试时由这个脚本占住
// 对外的端口：/auth/ 开头的请求它自己回答，其余原样转给手语多林国的开发服务。
// 手语多林国后端通过 PASSPORT_URL 指向这里的 /auth 来核验会话。
//
// 只做测试需要的几件事：登录（不发短信）、查会话、退出。不要用在测试以外的地方。
import http from 'node:http'
import net from 'node:net'
import { createHash, randomBytes } from 'node:crypto'

if (process.env.NODE_ENV === 'production') throw new Error('passport-stub is for tests only')

const PORT = Number(process.env.E2E_PORT ?? 3000)
const APP_PORT = Number(process.env.E2E_APP_PORT ?? 3001)
const COOKIE = 'shouyulove_account' // 通行证在本机 HTTP 调试时用的 Cookie 名
const sessions = new Map() // token -> phone

function userFor(phone) {
  const h = createHash('sha256').update(`e2e:${phone}`).digest('hex')
  const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`
  return { id, phoneMasked: `${phone.slice(0, 3)}****${phone.slice(7)}`, role: 'user', isAdmin: false, isSuperAdmin: false }
}

function sessionPhone(req) {
  const match = /(?:^|;\s*)shouyulove_account=([^;]+)/.exec(req.headers.cookie ?? '')
  return match ? sessions.get(match[1]) : undefined
}

function json(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  try { return JSON.parse(raw || '{}') } catch { return {} }
}

// 登录页会加载这个脚本。真的 SDK 弹出登录框，这里直接用 window.__E2E_PHONE__ 登录。
const SDK = `window.ShouyuAuth = {
  async openModal() {
    const res = await fetch('/auth/api/test-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: window.__E2E_PHONE__ || '13800000000' }),
    })
    return res.ok ? { user: (await res.json()).user } : null
  },
}`

async function passport(req, res, path) {
  if (path === '/healthz') return json(res, 200, { ok: true })
  if (path === '/sdk.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(SDK)
  }
  if (path === '/api/me' || path === '/api/session') {
    const phone = sessionPhone(req)
    return json(res, 200, { authenticated: Boolean(phone), user: phone ? userFor(phone) : null })
  }
  if (path === '/api/test-login' && req.method === 'POST') {
    const phone = String((await readJson(req)).phone ?? '')
    if (!/^1\d{10}$/.test(phone)) return json(res, 400, { message: 'phone must be 11 digits' })
    const token = randomBytes(24).toString('base64url')
    sessions.set(token, phone)
    return json(res, 200, { user: userFor(phone) }, { 'Set-Cookie': `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax` })
  }
  if (path === '/api/logout' && req.method === 'POST') {
    const match = /(?:^|;\s*)shouyulove_account=([^;]+)/.exec(req.headers.cookie ?? '')
    if (match) sessions.delete(match[1])
    return json(res, 200, { user: null }, { 'Set-Cookie': `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` })
  }
  return json(res, 404, { message: 'not found' })
}

const server = http.createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (path === '/auth' || path.startsWith('/auth/')) {
    passport(req, res, path.slice(5) || '/').catch(() => json(res, 500, { message: 'stub error' }))
    return
  }
  const upstream = http.request(
    { host: '127.0.0.1', port: APP_PORT, path: req.url, method: req.method, headers: req.headers },
    (reply) => { res.writeHead(reply.statusCode ?? 502, reply.headers); reply.pipe(res) },
  )
  upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end('app is not running') })
  // 浏览器断开（比如关掉一条服务器推送）时把后面的连接也断掉，手语多林国靠这个知道人走了
  res.on('close', () => upstream.destroy())
  req.pipe(upstream)
})

// 开发服务的热更新走 WebSocket，原样接过去
server.on('upgrade', (req, socket, head) => {
  const upstream = net.connect(APP_PORT, '127.0.0.1', () => {
    const lines = Object.entries(req.headers).map(([key, value]) => `${key}: ${value}`)
    upstream.write(`${req.method} ${req.url} HTTP/1.1\r\n${lines.join('\r\n')}\r\n\r\n`)
    upstream.write(head)
    socket.pipe(upstream)
    upstream.pipe(socket)
  })
  upstream.on('error', () => socket.destroy())
  socket.on('error', () => upstream.destroy())
})

server.listen(PORT, () => console.log(`passport stub on http://localhost:${PORT} -> app :${APP_PORT}`))
