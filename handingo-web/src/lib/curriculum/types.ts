import type { StudyWord } from '@/lib/sentences/library'

export type UnitSummary = {
  id: string
  order: number
  title: string
  description: string
  iconKey: string
}

export type LessonSummary = {
  id: string
  order: number
  title: string
  questionCount: number
  kind?: string
}

export type LessonTreeItem = {
  unit: UnitSummary
  lessons: LessonSummary[]
}

export type QuestionType = 'sign2word' | 'word2sign' | 'sentence-meaning'

export type SentenceFeedback = {
  translation: string
  words: string[]
  dictionary: Record<string, StudyWord>
}

export type LearnQuestion = {
  id: string
  order: number
  type: QuestionType
  promptText: string | null
  contextText?: string | null
  promptMediaPath: string | null
  promptVideoUrl?: string
  /** 词意和句意题使用文字选项，选手势题使用图片路径。 */
  choices: string[]
}

export type MistakeItem = {
  questionId: string
  lessonId: string
  lessonTitle: string
  promptText: string | null
  promptMediaPath: string | null
  type: QuestionType
  timesWrong: number
  lastWrongAt: Date
}

