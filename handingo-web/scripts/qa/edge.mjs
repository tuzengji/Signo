// 本机扮演线上 Nginx 的角色：HTTPS 入口，去掉 /Handingo 前缀后交给（经 SSH 隧道的）网关副本
import https from 'node:https'; import http from 'node:http'; import { readFileSync } from 'node:fs'
const dir = process.argv[2]
https.createServer({ key: readFileSync(dir + '/tls.key'), cert: readFileSync(dir + '/tls.crt') }, (req, res) => {
  const prefix = '/Handingo'
  if (!(req.url === prefix || req.url.startsWith(prefix + '/'))) { res.writeHead(404); return res.end('not handingo') }
  const headers = { ...req.headers, 'x-forwarded-proto': 'https', 'x-real-ip': '127.0.0.1' }
  // SSH 隧道偶尔会在一阵并发请求里掉一个连接。只读的请求（GET、HEAD）在还没收到任何回应时重试两次，
  // 免得把隧道的毛病记成应用的毛病；会改数据的请求不重试。
  const send = (left) => {
    const up = http.request({ host: '127.0.0.1', port: 29961, path: req.url.slice(prefix.length) || '/', method: req.method, headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res) })
    up.on('error', () => {
      if (res.headersSent || res.destroyed) return res.end()
      if (left > 0 && (req.method === 'GET' || req.method === 'HEAD')) { console.log('retry', req.url); return setTimeout(() => send(left - 1), 150) }
      res.writeHead(502); res.end('upstream down')
    })
    res.on('close', () => up.destroy())
    if (req.method === 'GET' || req.method === 'HEAD') up.end(); else req.pipe(up)
  }
  send(2)
}).listen(3443, '127.0.0.1', () => console.log('edge on 3443'))
