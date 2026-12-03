import { prisma } from '@/lib/db'
import { tidyDescription } from '@/lib/signDb/text'
import type { LearnQuestion, LessonTreeItem, MistakeItem, QuestionType, SentenceFeedback } from './types'
import { getDictionaryIllustrations, type DictionaryIllustration } from '@/lib/signDb/library'
import { getSignImageVideoUrl } from '@/lib/signDb/video'
import { EXAM_QUESTION_COUNT } from '@/config/exam'
import type { ExamAnswer } from './exam.schema'
import { mainChapterLessonId, mainChapterSentenceId, sentenceChapters } from '@/lib/sentences/chapters'
import { buildSentenceLesson } from '@/lib/sentences/library'
import { trackAccess, type TrackUnit } from './unlock'

const themedUnitIds = sentenceChapters.map((chapter) => chapter.mainUnitId)
const sentenceQuestions = new Map(sentenceChapters.flatMap((chapter) => chapter.units.flatMap((unit) =>
  unit.questions.map((question) => [
    mainChapterSentenceId(mainChapterLessonId(chapter, unit.id), question.file), { unit, question },
  ] as const),
)))

export async function getExamUnit(unitId: string) {
  return prisma.unit.findUnique({ where: { id: unitId }, select: { id: true, title: true } })
}

export async function getLessonTree(): Promise<LessonTreeItem[]> {
  const units = await prisma.unit.findMany({
    orderBy: { order: 'asc' },
    include: {
      lessons: {
        orderBy: { order: 'asc' },
        include: { _count: { select: { questions: true } } },
      },
    },
  })

  return units.map((u) => ({
    unit: {
      id: u.id,
      order: u.order,
      title: u.title,
      description: u.description,
      iconKey: u.iconKey,
    },
    lessons: u.lessons.map((l) => ({
      id: l.id,
      order: l.order,
      title: l.title,
      kind: l.kind,
      questionCount: l._count.questions,
    })),
  }))
}

export async function getQuestionsForLesson(
  lessonId: string,
): Promise<LearnQuestion[]> {
  const qs = await prisma.question.findMany({
    where: { lessonId },
    orderBy: { order: 'asc' },
    include: { promptMedia: true },
  })

  return qs.map(toLearnQuestion)
}

/** Previously completed vocabulary chapters keep their unlocks when new scenes are appended. */
export async function getCompletedUnitIds(userId: string): Promise<string[]> {
  const [units, clears, passes] = await Promise.all([
    prisma.unit.findMany({ select: { id: true, lessons: { where: { kind: { in: ['vocabulary', 'themed'] } }, select: { id: true } } } }),
    prisma.lessonClear.findMany({ where: { userId }, select: { lessonId: true } }),
    prisma.unitFinalExamPass.findMany({ where: { userId }, select: { unitId: true } }),
  ])
  const completed = new Set(clears.map((clear) => clear.lessonId))
  return [...new Set([...passes.map((pass) => pass.unitId), ...units.filter((unit) => unit.lessons.length > 0 && unit.lessons.every((lesson) => completed.has(lesson.id))).map((unit) => unit.id)])]
}

export type UnitAccess = {
  /** 还锁着的单元（两条线的都在里面） */
  locked: string[]
  /** 两条线各自还有几个开放名额：主题单元一条线，专项词汇一条线 */
  credits: { themed: number; vocabulary: number }
}

/** 这位同学（或游客，传 null）的单元开放情况。规则见 unlock.ts。 */
export async function getUnitAccess(userId: string | null): Promise<UnitAccess> {
  const [units, clears, passes, chosen] = await Promise.all([
    prisma.unit.findMany({ orderBy: { order: 'asc' }, select: { id: true, lessons: { select: { id: true, kind: true } } } }),
    userId ? prisma.lessonClear.findMany({ where: { userId }, select: { lessonId: true } }) : [],
    userId ? prisma.unitFinalExamPass.findMany({ where: { userId }, select: { unitId: true } }) : [],
    userId ? prisma.unitUnlock.findMany({ where: { userId }, select: { unitId: true } }) : [],
  ])
  const cleared = new Set(clears.map((clear) => clear.lessonId))
  const passed = new Set(passes.map((pass) => pass.unitId))
  const picked = new Set(chosen.map((row) => row.unitId))
  const toTrack = (unit: (typeof units)[number]): TrackUnit => {
    const core = unit.lessons.filter((lesson) => lesson.kind === 'vocabulary' || lesson.kind === 'themed')
    return {
      id: unit.id,
      // 没有关卡的单元算通关，不占着位置
      completed: passed.has(unit.id) || core.every((lesson) => cleared.has(lesson.id)),
      started: unit.lessons.some((lesson) => cleared.has(lesson.id)),
      chosen: picked.has(unit.id),
    }
  }
  const themed = trackAccess(units.filter((unit) => themedUnitIds.includes(unit.id)).map(toTrack))
  const vocabulary = trackAccess(units.filter((unit) => !themedUnitIds.includes(unit.id)).map(toTrack))
  return { locked: [...themed.locked, ...vocabulary.locked], credits: { themed: themed.credits, vocabulary: vocabulary.credits } }
}

export async function isUnitUnlockedForUser(userId: string, unitId: string): Promise<boolean> {
  return !(await getUnitAccess(userId)).locked.includes(unitId)
}

export type ChooseUnitResult = 'OK' | 'NOT_FOUND' | 'NOT_LOCKED' | 'NO_CREDIT'

/** 用一个名额开放一个锁着的单元。 */
export async function chooseUnit(userId: string, unitId: string): Promise<ChooseUnitResult> {
  if (!await prisma.unit.findUnique({ where: { id: unitId }, select: { id: true } })) return 'NOT_FOUND'
  const access = await getUnitAccess(userId)
  if (!access.locked.includes(unitId)) return 'NOT_LOCKED'
  if (access.credits[themedUnitIds.includes(unitId) ? 'themed' : 'vocabulary'] < 1) return 'NO_CREDIT'
  await prisma.unitUnlock.upsert({ where: { userId_unitId: { userId, unitId } }, create: { userId, unitId }, update: {} })
  return 'OK'
}

/** 手里的名额一共几个（两条线加起来）。通关前后各问一次，多出来的就是这次新得的。 */
export async function countUnitCredits(userId: string): Promise<number> {
  const { credits } = await getUnitAccess(userId)
  return credits.themed + credits.vocabulary
}

export async function isLessonUnlockedForUser(
  userId: string,
  lessonId: string,
): Promise<boolean> {
  const target = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      id: true,
      order: true,
      unitId: true,
      unit: { select: { order: true } },
    },
  })
  if (!target) return false

  const passedUnits = await getCompletedUnitIds(userId)
  if (passedUnits.includes(target.unitId)) return true
  if (await prisma.lessonClear.findFirst({ where: { userId, lessonId }, select: { id: true } })) return true
  // 单元还锁着：里面的关卡都进不去
  if (!await isUnitUnlockedForUser(userId, target.unitId)) return false

  // 开着的单元里，关卡一关一关往下开（不同单元之间互不牵连）
  const previousLessons = await prisma.lesson.findMany({
    where: { unitId: target.unitId, order: { lt: target.order } },
    select: { id: true },
  })

  if (previousLessons.length === 0) return true

  const previousIds = previousLessons.map((l) => l.id)
  const cleared = await prisma.lessonClear.findMany({
    where: { userId, lessonId: { in: previousIds } },
    select: { lessonId: true },
  })

  return new Set(cleared.map((c) => c.lessonId)).size === previousIds.length
}

export async function isQuestionUnlockedForUser(
  userId: string,
  questionId: string,
): Promise<boolean> {
  const q = await prisma.question.findUnique({
    where: { id: questionId },
    select: { lessonId: true },
  })
  if (!q) return false
  return isLessonUnlockedForUser(userId, q.lessonId)
}

function toLearnQuestion(q: {
  id: string
  order: number
  type: string
  promptText: string | null
  contextText?: string | null
  promptMedia: { path: string } | null
  choicesJson: string
}): LearnQuestion {
  const type = questionType(q.type)
  const promptMediaPath = q.promptMedia?.path ?? null
  const promptVideoUrl = type === 'sentence-meaning' ? promptMediaPath ?? undefined
    : type === 'sign2word' ? getSignImageVideoUrl(promptMediaPath) : undefined
  return {
    id: q.id,
    order: q.order,
    type,
    promptText: q.promptText,
    contextText: q.contextText ?? null,
    promptMediaPath: type === 'sentence-meaning' ? null : promptMediaPath,
    ...(promptVideoUrl ? { promptVideoUrl } : {}),
    choices: safeParseChoices(q.choicesJson),
  }
}

function questionType(type: string): QuestionType {
  return type === 'word2sign' || type === 'sentence-meaning' ? type : 'sign2word'
}

export async function getQuestionsByIds(ids: string[]): Promise<LearnQuestion[]> {
  const rows = await prisma.question.findMany({ where: { id: { in: ids } }, include: { promptMedia: true } })
  const byId = new Map(rows.map((row) => [row.id, row]))
  return ids.flatMap((id) => byId.has(id) ? [toLearnQuestion(byId.get(id)!)] : [])
}

/** Random-shuffle helper; uses Math.random by default but accepts a stub for tests. */
function shuffleSlice<T>(arr: T[], n: number, rand: () => number): T[] {
  const copy = arr.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}

/** Pull `size` random questions across every lesson in a unit (期末考试题库)。
 *  Returns LearnQuestion-shaped DTOs without answerIndex; grade via /api/learn/grade-question. */
export async function getExamPoolForUnit(
  unitId: string,
  size = EXAM_QUESTION_COUNT,
  rand: () => number = Math.random,
): Promise<LearnQuestion[]> {
  const qs = await prisma.question.findMany({
    where: { lesson: { unitId } },
    include: { promptMedia: true },
  })
  if (qs.length < size) return []
  if (themedUnitIds.includes(unitId)) {
    const sentencePool = qs.filter((q) => q.type === 'sentence-meaning')
    const sentences = shuffleSlice(sentencePool, Math.min(sentencePool.length, size), rand)
    const words = shuffleSlice(qs.filter((q) => q.type !== 'sentence-meaning'), size - sentences.length, rand)
    return [...words, ...sentences].map(toLearnQuestion)
  }
  return shuffleSlice(qs, size, rand).map(toLearnQuestion)
}

/** Verify a full, distinct set of answers from this unit before awarding a pass. */
export async function validateExamAnswers(
  unitId: string,
  answers: ExamAnswer[],
): Promise<'BAD_QUESTIONS' | 'NOT_ALL_CORRECT' | null> {
  const ids = answers.map((answer) => answer.questionId)
  if (answers.length !== EXAM_QUESTION_COUNT || new Set(ids).size !== EXAM_QUESTION_COUNT) {
    return 'BAD_QUESTIONS'
  }
  const rows = await prisma.question.findMany({
    where: { id: { in: ids }, lesson: { unitId } },
    select: { id: true, answerIndex: true },
  })
  if (rows.length !== EXAM_QUESTION_COUNT) return 'BAD_QUESTIONS'
  const key = new Map(rows.map((row) => [row.id, row.answerIndex]))
  return answers.some((answer) => key.get(answer.questionId) !== answer.choice)
    ? 'NOT_ALL_CORRECT' : null
}

export async function gradeAnswer(
  questionId: string,
  choiceIndex: number,
): Promise<{ correct: boolean }> {
  const q = await prisma.question.findUnique({ where: { id: questionId } })
  if (!q) return { correct: false }
  return { correct: q.answerIndex === choiceIndex }
}

/** Pure grading lookup for feedback; attempts.gradeAndRecord records observed answers.
 * Completion rewards never manufacture learning history. */
export async function gradeQuestionDetailed(
  questionId: string,
  choiceIndex: number,
): Promise<{ isCorrect: boolean; correctIndex: number; explanation: string | null; illustrations: DictionaryIllustration[]; answerVideoUrl?: string; sentence?: SentenceFeedback } | null> {
  const q = await prisma.question.findUnique({
    where: { id: questionId },
    select: { answerIndex: true, explanation: true, type: true, choicesJson: true, promptMedia: { select: { path: true } } },
  })
  if (!q) return null
  const imagePath = q.type === 'word2sign' ? safeParseChoices(q.choicesJson)[q.answerIndex] : q.promptMedia?.path
  const signId = imagePath?.match(/^\/api\/signs\/image\/(\d+)$/)?.[1]
  const answerVideoUrl = q.type === 'word2sign' ? getSignImageVideoUrl(imagePath) : undefined
  const scene = q.type === 'sentence-meaning' ? sentenceQuestions.get(questionId) : undefined
  const sentence = scene ? {
    translation: scene.question.translation,
    words: scene.question.words,
    dictionary: buildSentenceLesson({ ...scene.unit, preparation: [], questions: [scene.question] }, 'sentence').words,
  } : undefined
  return {
    isCorrect: q.answerIndex === choiceIndex,
    correctIndex: q.answerIndex,
    explanation: tidyDescription(q.explanation),
    illustrations: signId ? getDictionaryIllustrations(Number(signId)) : [],
    ...(answerVideoUrl ? { answerVideoUrl } : {}),
    ...(sentence ? { sentence } : {}),
  }
}

export async function getQuestionsMapForLesson(lessonId: string) {
  const qs = await prisma.question.findMany({
    where: { lessonId },
    select: { id: true, answerIndex: true },
  })
  return new Map(qs.map((q) => [q.id, q.answerIndex]))
}

/** 用户最近的错题汇总，按最近一次错误时间倒序 */
export async function getRecentMistakes(
  userId: string,
  limit = 20,
): Promise<MistakeItem[]> {
  const wrongs = await prisma.attempt.findMany({
    where: { userId, isCorrect: false },
    orderBy: { answeredAt: 'desc' },
    take: limit * 4,
    include: {
      question: {
        include: { promptMedia: true, lesson: true },
      },
    },
  })
  const byQ = new Map<string, MistakeItem>()
  for (const w of wrongs) {
    const q = w.question
    const existing = byQ.get(q.id)
    if (existing) {
      existing.timesWrong += 1
      continue
    }
    byQ.set(q.id, {
      questionId: q.id,
      lessonId: q.lessonId,
      lessonTitle: q.lesson.title,
      promptText: q.promptText,
      promptMediaPath: q.type === 'sentence-meaning' ? null : q.promptMedia?.path ?? null,
      type: questionType(q.type),
      timesWrong: 1,
      lastWrongAt: w.answeredAt,
    })
    if (byQ.size >= limit) break
  }
  return Array.from(byQ.values())
}

/** 拼出复习关题目集：取用户最近 N 道错题（去重），补全为 LearnQuestion */
export async function getReviewSet(
  userId: string,
  size = 6,
): Promise<LearnQuestion[]> {
  const mistakes = await getRecentMistakes(userId, size)
  if (mistakes.length === 0) return []
  const ids = mistakes.map((m) => m.questionId)
  const qs = await prisma.question.findMany({
    where: { id: { in: ids } },
    include: { promptMedia: true },
  })
  const map = new Map(qs.map((q) => [q.id, q]))
  return mistakes
    .map((m, i) => {
      const q = map.get(m.questionId)
      if (!q) return null
      return { ...toLearnQuestion(q), order: i }
    })
    .filter((x): x is LearnQuestion => x !== null)
}

/** 只给 questionId → answerIndex 的映射（review 用，不依赖 lessonId） */
export async function getQuestionsMapByIds(questionIds: string[]) {
  const qs = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: { id: true, answerIndex: true },
  })
  return new Map(qs.map((q) => [q.id, q.answerIndex]))
}

function safeParseChoices(raw: string): string[] {
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v.map(String) : []
  } catch {
    return []
  }
}
