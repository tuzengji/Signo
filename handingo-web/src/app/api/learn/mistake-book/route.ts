import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { logger } from '@/lib/logger'
import { MistakeInput } from '@/lib/mistakeBook/mistakeBook.schema'
import { listMistakeIds, setMistake } from '@/lib/mistakeBook/service'

/** 我的错题本里有哪些题（答题页用它决定按钮显示「加入」还是「已加入」）。 */
export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  return NextResponse.json({ ids: await listMistakeIds(user.id) })
}

/** 把一道题加入或移出错题本。 */
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const parsed = MistakeInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'bad input' }, { status: 400 })
  try {
    const result = await setMistake(user.id, parsed.data.questionId, parsed.data.saved)
    if (!result) return NextResponse.json({ error: 'not found' }, { status: 404 })
    return NextResponse.json(result)
  } catch (err) {
    logger.error({ err }, 'mistakeBook.set: failed')
    return NextResponse.json({ error: 'server error' }, { status: 500 })
  }
}
