import { prisma } from '@/lib/db'
import { getLibraryEntry } from '@/lib/signDb/library'
import { getQuestionsByIds } from '@/lib/curriculum/service'
import { buildWordRecords, sortWordRecords, type WordEvent } from './records'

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

export async function getWordbook(userId: string, input: { tab?: string; sort?: string; unitId?: string; q?: string; page?: number }) {
  const tab = input.tab === 'learned' ? 'learned' : 'mistakes'
  const sort = tab === 'mistakes' && input.sort === 'frequency' ? 'frequency' : tab === 'learned' && input.sort === 'alpha' ? 'alpha' : 'time'
  const q = (input.q ?? '').trim().slice(0, 80)
  const all = await getWordRecords(userId, input.unitId)
  const filtered = q ? all.filter((word) => {
    const entry = getLibraryEntry(word.signId)
    return word.label.includes(q) || entry?.meanings.some((meaning) => meaning.text.includes(q))
  }) : all
  const ordered = sortWordRecords(filtered, tab, sort)
  const pages = Math.max(1, Math.ceil(ordered.length / 24))
  const page = Math.max(1, Math.min(pages, Number.isSafeInteger(input.page) ? input.page! : 1))
  return { tab, sort, q, page, pages, total: ordered.length, items: ordered.slice((page - 1) * 24, page * 24),
    mistakes: filtered.filter((word) => word.wrongCount).length, learned: filtered.filter((word) => word.firstLearnedAt).length }
}

export async function createReview(userId: string, input: { unitId?: string; signId?: number; mode?: string } = {}) {
  const now = Date.now()
  const words = await getWordRecords(userId, input.unitId)
  const eligible = words.filter((word) => input.signId ? word.signId === input.signId
    : input.mode === 'learned' ? !!word.firstLearnedAt
    : input.unitId || input.mode === 'mistakes' ? word.wrongCount > 0
    : word.needsReview || +word.nextReviewAt <= now)
  eligible.sort((a, b) => Number(b.needsReview) - Number(a.needsReview) || +a.nextReviewAt - +b.nextReviewAt || b.wrongCount - a.wrongCount)
  const sentenceMistakes = input.unitId && !input.signId && input.mode !== 'learned'
    ? await prisma.attempt.findMany({
      where: { userId, isCorrect: false, question: { type: 'sentence-meaning', lesson: { unitId: input.unitId } } },
      select: { questionId: true },
      orderBy: { answeredAt: 'desc' },
      distinct: ['questionId'],
      take: 3,
    }) : []
  const wordLimit = input.signId ? 1 : 8 - sentenceMistakes.length
  const questions = await getQuestionsByIds([
    ...eligible.slice(0, wordLimit).map((word) => word.questionId),
    ...sentenceMistakes.map((mistake) => mistake.questionId),
  ])
  const unit = input.unitId ? await prisma.unit.findUnique({ where: { id: input.unitId }, select: { title: true } }) : null
  if (!questions.length) return { sessionId: null, questions, title: unit ? `${unit.title} · 错题复习` : '今日复习' }
  const session = await prisma.reviewSession.create({ data: { userId, unitId: input.unitId, questionIdsJson: JSON.stringify(questions.map((question) => question.id)) } })
  return { sessionId: session.id, questions, title: unit ? `${unit.title} · 错题复习` : input.signId ? '词语巩固' : '今日复习' }
}

export async function getChapterMistakeCounts(userId: string) {
  const rows = await prisma.attempt.findMany({ where: { userId, isCorrect: false, origin: { not: 'unit-unlock' } }, include: { question: { include: { promptMedia: true, lesson: { select: { unitId: true } } } } } })
  const sets = new Map<string, Set<string>>()
  for (const row of rows) {
    const unitId = row.question.lesson.unitId
    if (!sets.has(unitId)) sets.set(unitId, new Set())
    const mistakes = sets.get(unitId)!
    if (row.question.type === 'sentence-meaning') {
      mistakes.add(row.question.id)
      continue
    }
    let image = row.question.promptMedia?.path
    if (row.question.type === 'word2sign') {
      try { image = JSON.parse(row.question.choicesJson)[row.question.answerIndex] } catch { continue }
    }
    const signId = Number(image?.match(/^\/api\/signs\/image\/(\d+)$/)?.[1])
    if (signId) mistakes.add(String(signId))
  }
  return Object.fromEntries([...sets].map(([id, questions]) => [id, questions.size]))
}
