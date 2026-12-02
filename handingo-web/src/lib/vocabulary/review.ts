import { prisma } from '@/lib/db'
import { getQuestionsMapByIds } from '@/lib/curriculum/service'
import { validateCompleteCorrectAnswers, type SubmittedAnswer } from '@/lib/curriculum/clearValidation'
import { recordSubmittedAnswers } from '@/lib/curriculum/attempts'
import { onReviewClear } from '@/lib/progress/service'
import { transaction } from '@/lib/transaction'

export async function completeReview(userId: string, sessionId: string, answers: SubmittedAnswer[]) {
  const session = await prisma.reviewSession.findUnique({ where: { id: sessionId } })
  if (!session || session.userId !== userId) throw new Error('REVIEW_SESSION_INVALID')
  if (session.resultJson) return JSON.parse(session.resultJson)
  const ids = JSON.parse(session.questionIdsJson) as string[]
  const correctMap = await getQuestionsMapByIds(ids)
  const validation = validateCompleteCorrectAnswers(correctMap, answers)
  if (!validation.ok) throw new Error(validation.code)
  return transaction(async (db) => {
    const fresh = await db.reviewSession.findUnique({ where: { id: sessionId } })
    if (fresh?.resultJson) return JSON.parse(fresh.resultJson)
    const claim = await db.reviewSession.updateMany({ where: { id: sessionId, userId, completedAt: null }, data: { completedAt: new Date() } })
    if (!claim.count) throw new Error('REVIEW_PROCESSING')
    await recordSubmittedAnswers(userId, sessionId, 'review', answers, db)
    const result = await onReviewClear({ userId, graded: validation.graded }, db)
    await db.reviewSession.update({ where: { id: sessionId }, data: { resultJson: JSON.stringify(result) } })
    return result
  })
}
