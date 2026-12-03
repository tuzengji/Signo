import { createReadStream } from 'node:fs'
import { extname } from 'node:path'
import { Readable } from 'node:stream'
import { getDictionaryIllustrationPath } from '@/lib/signDb/library'

export async function GET(_request: Request, context: { params: Promise<{ signId: string; index: string }> }) {
  const { signId, index } = await context.params
  const path = getDictionaryIllustrationPath(Number(signId), Number(index))
  if (!path) return new Response('not found', { status: 404 })
  const types: Record<string, string> = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
  return new Response(Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>, {
    headers: { 'Content-Type': types[extname(path).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'public, max-age=86400' },
  })
}
