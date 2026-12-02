import { createReadStream, statSync } from 'node:fs'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { signDbImagesRoot } from './db'
import { onlineOriginal, streamOnlineOriginal } from './source-original'

function localVideo(signId: number, edition: 'pku' | 'source-original' = 'pku') {
  if (!Number.isSafeInteger(signId) || signId < 1) return null
  const path = join(signDbImagesRoot(), 'videos', edition, `${signId}.mp4`)
  const stats = statSync(path, { throwIfNoEntry: false })
  return stats?.isFile() && stats.size > 0 ? { path, size: stats.size } : null
}

export function getSignVideoUrl(signId: number): string | undefined {
  if (localVideo(signId, 'source-original') || onlineOriginal(signId)) return `/api/signs/video/${signId}?v=original`
  return localVideo(signId) ? `/api/signs/video/${signId}` : undefined
}

export function getSignImageVideoUrl(imagePath?: string | null): string | undefined {
  const id = imagePath?.match(/^\/api\/signs\/image\/([1-9]\d*)$/)?.[1]
  return id ? getSignVideoUrl(Number(id)) : undefined
}

export function serveSignVideo(signId: number, range: string | null, head: boolean, edition: 'pku' | 'source-original' = 'pku') {
  const file = localVideo(signId, edition)
  if (!file) return new Response(null, { status: 404 })
  const headers = new Headers({ 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600' })
  let start = 0
  let end = file.size - 1
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    const first = match?.[1] ?? ''
    const last = match?.[2] ?? ''
    const a = Number(first)
    const b = Number(last)
    if (first) { start = a; if (last) end = Math.min(end, b) }
    else if (last) start = Math.max(0, file.size - b)
    if ((!first && !last) || !Number.isSafeInteger(a) || !Number.isSafeInteger(b) || start > end) {
      headers.set('Content-Range', `bytes */${file.size}`)
      return new Response(null, { status: 416, headers })
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${file.size}`)
  }
  headers.set('Content-Length', String(end - start + 1))
  const body = head ? null : Readable.toWeb(createReadStream(file.path, { start, end })) as unknown as ReadableStream<Uint8Array>
  return new Response(body, { status: range ? 206 : 200, headers })
}

export function serveVideoRequest(signId: number, request: Request, head: boolean) {
  const range = request.headers.get('range')
  if (new URL(request.url).searchParams.get('v') === 'original') {
    if (localVideo(signId, 'source-original')) return serveSignVideo(signId, range, head, 'source-original')
    return streamOnlineOriginal(signId, request, head)
  }
  return serveSignVideo(signId, range, head)
}
