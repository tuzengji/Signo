import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { gradeQuestionDetailed } from './service'
import type { Transaction } from '@/lib/transaction'

export const GradeQuestionInput = z.object({
  questionId: z.string().min(1), choice: z.number().int().min(0).max(3),
  eventId: z.string().uuid().optional(), practiceId: z.string().min(1).max(150).optional(),
  origin: z.enum(['lesson', 'review', 'exam']).default('lesson'),
  msSpent: z.number().int().min(0).max(86400000).default(0),
})

export async function gradeAndRecord(userId: string, input: z.infer<typeof GradeQuestionInput>) {
  const eventId = `${userId}:${input.eventId ?? randomUUID()}`
  const prior = await prisma.attempt.findUnique({ where: { eventId } })
  if (prior) {
    if (prior.questionId !== input.questionId || prior.choice !== input.choice || prior.practiceId !== (input.practiceId ?? null) || prior.origin !== input.origin) throw new Error('ANSWER_EVENT_CONFLICT')
    return gradeQuestionDetailed(input.questionId, input.choice)
  }
  if (input.origin === 'review' && input.practiceId) {
    const session = await prisma.reviewSession.findUnique({ where: { id: input.practiceId } })
    if (!session || session.userId !== userId || session.completedAt || !JSON.parse(session.questionIdsJson).includes(input.questionId)) throw new Error('REVIEW_SESSION_INVALID')
  }
  const result = await gradeQuestionDetailed(input.questionId, input.choice)
  if (!result) return null
  try {
    await prisma.attempt.create({ data: { userId, questionId: input.questionId, choice: input.choice,
      isCorrect: result.isCorrect, msSpent: input.msSpent, origin: input.origin, practiceId: input.practiceId, eventId } })
  } catch (error) {
    const saved = await prisma.attempt.findUnique({ where: { eventId } })
    if (!saved || saved.questionId !== input.questionId || saved.choice !== input.choice) throw error
  }
  return result
}

/** An actual submitted answer may be recorded if per-question feedback was not used.
 * Never manufacture answers for other questions in an unlocked unit. */
export async function recordSubmittedAnswers(userId: string, practiceId: string, origin: 'lesson' | 'review' | 'exam', answers: { questionId: string; choice: number; msSpent?: number }[], db: Transaction = prisma) {
  for (const answer of answers) {
    const existing = await db.attempt.findFirst({ where: { userId, practiceId, questionId: answer.questionId, choice: answer.choice, isCorrect: true } })
    if (!existing) await db.attempt.upsert({ where: { eventId: `${userId}:final:${practiceId}:${answer.questionId}` }, update: {},
      create: { userId, practiceId, origin, questionId: answer.questionId, choice: answer.choice, isCorrect: true,
        msSpent: answer.msSpent ?? 0, eventId: `${userId}:final:${practiceId}:${answer.questionId}` } })
  }
}
