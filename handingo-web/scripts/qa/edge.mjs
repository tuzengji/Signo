// 本机扮演线上 Nginx 的角色：HTTPS 入口，去掉 /Handingo 前缀后交给（经 SSH 隧道的）网关副本
import https from 'node:https'; import http from 'node:http'; import { readFileSync } from 'node:fs'
const dir = process.argv[2]
https.createServer({ key: readFileSync(dir + '/tls.key'), cert: readFileSync(dir + '/tls.crt') }, (req, res) => {
  const prefix = '/Handingo'
  if (!(req.url === prefix || req.url.startsWith(prefix + '/'))) { res.writeHead(404); return res.end('not handingo') }
  const headers = { ...req.headers, 'x-forwarded-proto': 'https', 'x-real-ip': '127.0.0.1' }
  const up = http.request({ host: '127.0.0.1', port: 29961, path: req.url.slice(prefix.length) || '/', method: req.method, headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res) })
  up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end('upstream down') })
  res.on('close', () => up.destroy()); req.pipe(up)
}).listen(3443, '127.0.0.1', () => console.log('edge on 3443'))
