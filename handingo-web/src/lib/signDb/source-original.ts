import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { signDbImagesRoot } from './db'

type Original = { path: string; size: number }
// 原始视频库的地址不写在代码里，由环境变量 HANDINGO_LIBRARY_HOST（旧名 SIGNO_LIBRARY_HOST）提供，形如 http://主机:端口；没配就不提供原始视频
const configuredHost = process.env.HANDINGO_LIBRARY_HOST ?? process.env.SIGNO_LIBRARY_HOST ?? ''
const host = /^https?:\/\/[A-Za-z0-9.:-]+$/.test(configuredHost) ? configuredHost : undefined
let cached: { path: string; mtime: number; entries: Record<string, Original> } | undefined

function sourcePassword() {
  const value = process.env.HANDINGO_LIBRARY_AUTH ?? process.env.SIGNO_LIBRARY_AUTH
  return value && /^[A-Za-z0-9._~-]+$/.test(value) ? value : undefined
}

export function onlineOriginal(signId: number): Original | undefined {
  if (!host || !sourcePassword() || !Number.isSafeInteger(signId) || signId < 1) return undefined
  const path = join(signDbImagesRoot(), 'sources', 'source-pack', 'media-index.json')
  const stats = statSync(path, { throwIfNoEntry: false })
  if (!stats?.isFile()) return undefined
  if (!cached || cached.path !== path || cached.mtime !== stats.mtimeMs) {
    try { cached = { path, mtime: stats.mtimeMs, entries: JSON.parse(readFileSync(path, 'utf8')) } }
    catch { return undefined }
  }
  const original = cached.entries?.[signId]
  if (original && /^ai_sign_dict\/video\/[A-Za-z0-9_-]+\.mp4$/.test(original.path)
    && Number.isSafeInteger(original.size) && original.size > 0 && original.size <= 100_000_000) return original
}

export async function streamOnlineOriginal(signId: number, request: Request, head: boolean) {
  const original = onlineOriginal(signId)
  const password = sourcePassword()
  if (!original || !password) return new Response(null, { status: 404 })
  const range = request.headers.get('range')
  if (range && !/^bytes=(\d+-\d*|-\d+)$/.test(range)) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${original.size}` } })
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(`${host}/data/videos/${original.path}`, {
      method: head ? 'HEAD' : 'GET', redirect: 'manual', cache: 'no-store',
      signal: AbortSignal.any([controller.signal, request.signal]),
      headers: { Cookie: `cppwd=${password}`, 'Accept-Encoding': 'identity', ...(range ? { Range: range } : {}) },
    })
    const length = Number(response.headers.get('content-length'))
    const contentRange = response.headers.get('content-range') ?? ''
    const partial = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(contentRange)
    const valid = response.status === 200 && length === original.size || response.status === 206 && !!partial
      && Number(partial[3]) === original.size && Number(partial[2]) - Number(partial[1]) + 1 === length
      && Number(partial[1]) >= 0 && Number(partial[2]) < original.size && length > 0
    if (!valid || response.headers.get('content-type')?.split(';')[0] !== 'video/mp4') {
      await response.body?.cancel()
      if (response.status === 416) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${original.size}` } })
      return new Response(null, { status: 502 })
    }
    return new Response(head ? null : response.body, {
      status: response.status,
      headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(length), 'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, max-age=3600', ...(partial ? { 'Content-Range': contentRange } : {}) },
    })
  } catch { return new Response(null, { status: 502 }) }
  finally { clearTimeout(timer) }
}
