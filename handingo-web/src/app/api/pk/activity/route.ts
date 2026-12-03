import { ActivityInput } from '@/lib/pk/pk.schema'
import { buildActivityRound } from '@/lib/pk/questionBank'
import { logger } from '@/lib/logger'

// A host-led, same-screen activity. Its answer key is intentionally supplied to
// the host and never enters ranked matches, account rewards or learning records.
export async function POST(req: Request) {
  const parsed = ActivityInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: '请选择有效的难度和题数' }, { status: 400 })
  try {
    return Response.json({ difficulty: parsed.data.difficulty, questions: buildActivityRound(parsed.data.difficulty, parsed.data.count, Math.random, new Set(parsed.data.exclude)) },
      { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    logger.error({ err }, 'pk.activity: failed to prepare round')
    return Response.json({ error: '题目准备失败，请再试一次' }, { status: 500 })
  }
}
