import { NextResponse } from 'next/server'
import { env } from '@/lib/env'
import { prisma } from '@/lib/db'

/** Test-only: returns a list of (questionId, answerIndex) for ALL questions in a unit
 *  so browser tests can solve a random exam draw deterministically. 404 in production. */
export async function GET(req: Request) {
  if (env().NODE_ENV === 'production') {
    return new Response('not found', { status: 404 })
  }
  const url = new URL(req.url)
  const unitId = url.searchParams.get('unitId')
  if (!unitId) return NextResponse.json({ error: 'missing unitId' }, { status: 400 })

  const rows = await prisma.question.findMany({
    where: { lesson: { unitId } },
    select: { id: true, answerIndex: true },
  })
  return NextResponse.json({ answerKey: Object.fromEntries(rows.map((r) => [r.id, r.answerIndex])) })
}
