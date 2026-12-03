// 只在联机对战验收期间运行的通行证替身：只监听本机回环，只认验收用的令牌。
const http = require('node:http'); const crypto = require('node:crypto')
http.createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname
  const m = /(?:^|;\s*)__Host-shouyulove_account=([^;]+)/.exec(req.headers.cookie || '')
  let user = null
  if (path === '/api/me' && m && /^qa-handingo-duel-[a-z0-9]{1,8}-[0-9a-f]{24}$/.test(m[1])) {
    const h = crypto.createHash('sha256').update('qa:' + m[1]).digest('hex')
    user = { id: `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`, phoneMasked: '100****0000', role: 'user' }
  }
  res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ authenticated: !!user, user }))
}).listen(19963, '127.0.0.1')
