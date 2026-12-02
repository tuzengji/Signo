import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { getQuestionsForLesson, isLessonUnlockedForUser } from '@/lib/curriculum/service'

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params
  const user = await getSessionUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const unlocked = await isLessonUnlockedForUser(user.id, id)
  if (!unlocked) {
    return NextResponse.json({ error: 'lesson locked' }, { status: 403 })
  }

  const questions = await getQuestionsForLesson(id)
  if (questions.length === 0) {
    return NextResponse.json({ error: 'lesson not found' }, { status: 404 })
  }
  return NextResponse.json(questions)
}
