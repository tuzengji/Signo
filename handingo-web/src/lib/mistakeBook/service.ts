import { prisma } from '@/lib/db'
import type { QuestionType } from '@/lib/curriculum/types'

/** 错题本：同学答题时自己点「加入错题本」收下的题目。系统不会自动往里放。 */

export const MISTAKES_PER_PAGE = 20

export type MistakeRecord = {
  questionId: string
  type: QuestionType
  /** 这道题的答案：词语题是那个词，句子题是那句话的意思 */
  label: string
  /** 词语题的手语图；句子题没有图 */
  image: string | null
  /** 能在词库里查到的话，是词库里的编号 */
  signId: number | null
  unitTitle: string
  addedAt: Date
}

const signIdOf = (path: string | null | undefined) => Number(path?.match(/^\/api\/signs\/image\/(\d+)$/)?.[1]) || null

function parseChoices(json: string): string[] {
  try {
    const value = JSON.parse(json)
    return Array.isArray(value) ? value.map(String) : []
  } catch { return [] }
}

export async function listMistakeIds(userId: string): Promise<string[]> {
  const rows = await prisma.mistakeNote.findMany({ where: { userId }, select: { questionId: true } })
  return rows.map((row) => row.questionId)
}

/** 加入或移出错题本。题目不存在时返回 null。重复加入、重复移出都不报错。 */
export async function setMistake(userId: string, questionId: string, saved: boolean): Promise<{ saved: boolean; count: number } | null> {
  if (saved) {
    const question = await prisma.question.findUnique({ where: { id: questionId }, select: { id: true } })
    if (!question) return null
    await prisma.mistakeNote.upsert({
      where: { userId_questionId: { userId, questionId } },
      create: { userId, questionId },
      update: {},
    })
  } else {
    await prisma.mistakeNote.deleteMany({ where: { userId, questionId } })
  }
  return { saved, count: await prisma.mistakeNote.count({ where: { userId } }) }
}

export async function getMistakeBook(userId: string, input: { page?: number } = {}) {
  const total = await prisma.mistakeNote.count({ where: { userId } })
  const pages = Math.max(1, Math.ceil(total / MISTAKES_PER_PAGE))
  const page = Math.max(1, Math.min(pages, Number.isSafeInteger(input.page) ? input.page! : 1))
  const rows = await prisma.mistakeNote.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * MISTAKES_PER_PAGE,
    take: MISTAKES_PER_PAGE,
    include: { question: { include: { promptMedia: true, lesson: { include: { unit: true } } } } },
  })
  const items: MistakeRecord[] = rows.map(({ question, createdAt }) => {
    const choices = parseChoices(question.choicesJson)
    const answer = choices[question.answerIndex] ?? ''
    const base = { questionId: question.id, unitTitle: question.lesson.unit.title, addedAt: createdAt }
    if (question.type === 'sentence-meaning') return { ...base, type: 'sentence-meaning', label: answer, image: null, signId: null }
    if (question.type === 'word2sign') return { ...base, type: 'word2sign', label: question.promptText ?? '', image: answer || null, signId: signIdOf(answer) }
    const image = question.promptMedia?.path ?? null
    return { ...base, type: 'sign2word', label: answer, image, signId: signIdOf(image) }
  })
  return { total, page, pages, items }
}

/** 每个单元里收了几道题（首页单元下面的入口用）。 */
export async function getMistakeCountsByUnit(userId: string): Promise<Record<string, number>> {
  const rows = await prisma.mistakeNote.findMany({ where: { userId }, select: { question: { select: { lesson: { select: { unitId: true } } } } } })
  const counts: Record<string, number> = {}
  for (const row of rows) counts[row.question.lesson.unitId] = (counts[row.question.lesson.unitId] ?? 0) + 1
  return counts
}

/** 从错题本里挑一组来练：指定一道题、某个单元，或者整本里随机挑。 */
export async function pickMistakeQuestionIds(userId: string, input: { questionId?: string; unitId?: string }, size = 8): Promise<string[]> {
  const rows = await prisma.mistakeNote.findMany({
    where: {
      userId,
      ...(input.questionId ? { questionId: input.questionId } : {}),
      ...(input.unitId ? { question: { lesson: { unitId: input.unitId } } } : {}),
    },
    select: { questionId: true },
  })
  const ids = rows.map((row) => row.questionId)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids.slice(0, size)
}
