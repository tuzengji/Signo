import { prisma } from '@/lib/db'
import { getLibraryEntry } from '@/lib/signDb/library'
import { getQuestionsByIds } from '@/lib/curriculum/service'
import { pickMistakeQuestionIds } from '@/lib/mistakeBook/service'
import { buildWordRecords, type WordEvent } from './records'

export async function getWordRecords(userId: string, unitId?: string) {
  const attempts = await prisma.attempt.findMany({
    where: { userId, origin: { not: 'unit-unlock' }, ...(unitId ? { question: { lesson: { unitId } } } : {}) },
    include: { question: { include: { promptMedia: true, lesson: { include: { unit: true } } } } },
    orderBy: [{ answeredAt: 'asc' }, { id: 'asc' }],
  })
  const metadata = new Map<number, ReturnType<typeof getLibraryEntry>>()
  const events: WordEvent[] = []
  for (const attempt of attempts) {
    const question = attempt.question
    let url = question.promptMedia?.path
    if (question.type === 'word2sign') {
      try { url = JSON.parse(question.choicesJson)[question.answerIndex] } catch { continue }
    }
    const id = Number(url?.match(/^\/api\/signs\/image\/(\d+)$/)?.[1])
    if (!id) continue
    if (!metadata.has(id)) metadata.set(id, getLibraryEntry(id))
    const sign = metadata.get(id)
    if (!sign) continue
    const label = (sign.sourceEntry ?? sign.meanings[0]?.text ?? '').split('（')[0].replace(/[①-⑳❶-❿]/g, '')
    events.push({ signId: id, label, initial: /^[A-Z]$/i.test(sign.letter) ? sign.letter.toUpperCase() : '#',
      questionId: question.id, unitId: question.lesson.unitId, unitTitle: question.lesson.unit.title,
      at: attempt.answeredAt, correct: attempt.isCorrect, origin: attempt.origin })
  }
  return buildWordRecords(events)
}

/** 开一组复习。带 mode=book、单元或题号时从错题本里挑；什么都不带是「今日复习」（答错过、到了该再看的词）。 */
export async function createReview(userId: string, input: { unitId?: string; questionId?: string; mode?: string } = {}) {
  const fromBook = input.mode === 'book' || !!input.unitId || !!input.questionId
  let questionIds: string[]
  let title = '今日复习'
  if (fromBook) {
    questionIds = await pickMistakeQuestionIds(userId, { questionId: input.questionId, unitId: input.unitId })
    const unit = input.unitId ? await prisma.unit.findUnique({ where: { id: input.unitId }, select: { title: true } }) : null
    title = input.questionId ? '再练一次' : unit ? `${unit.title} · 错题本` : '错题本练习'
  } else {
    const now = Date.now()
    const words = (await getWordRecords(userId)).filter((word) => word.needsReview || +word.nextReviewAt <= now)
    words.sort((a, b) => Number(b.needsReview) - Number(a.needsReview) || +a.nextReviewAt - +b.nextReviewAt || b.wrongCount - a.wrongCount)
    questionIds = words.slice(0, 8).map((word) => word.questionId)
  }
  const questions = await getQuestionsByIds(questionIds)
  if (!questions.length) return { sessionId: null, questions, title, fromBook }
  const session = await prisma.reviewSession.create({ data: { userId, unitId: input.unitId, questionIdsJson: JSON.stringify(questions.map((question) => question.id)) } })
  return { sessionId: session.id, questions, title, fromBook }
}
