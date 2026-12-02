import { findSignsByMeaning } from '@/lib/signDb/service'
import { getSignVideoUrl } from '@/lib/signDb/video'
import { sentenceDialogues } from './dialogues'
import sceneData from './scenes.json'

const sources: Record<string, { bvid: string; title: string }> = {
  basic: { bvid: 'BV1KA411V7KC', title: '《中国手语教程》初级 · 复旦音像' },
  intermediate: { bvid: 'BV19V4y1D7NY', title: '《中国手语教程》中级 · 复旦音像' },
  zheng: { bvid: 'BV1ks411J7H8', title: '《手语基础》配套视频 · 郑璇主编' },
}

export type DialogueLine = {
  speaker: string
  text: string
  tip: string
  from: number
  to: number
}

export type SentenceQuestion = {
  source?: string
  file: string
  start: number
  part: number
  prompt?: string
  options: string[]
  answers: string[]
  translation: string
  explanation: string
  words: string[]
}

export type SentenceScene = {
  id: string
  title: string
  source: string
  preparation: string[]
  questions: SentenceQuestion[]
  wordNotes?: Partial<Record<string, { meaning?: string; related?: string[]; lookup?: string }>>
}

type DialogueSegment = Omit<SentenceQuestion, 'part' | 'translation' | 'prompt'> & {
  prompt: string
  lines: DialogueLine[]
}

export type SentenceDialogue = {
  sceneId: string
  title: string
  source: string
  part: number
  wordNotes?: SentenceScene['wordNotes']
  segments: DialogueSegment[]
}

type LessonQuestion = SentenceQuestion | (DialogueSegment & { part: number })

export type StudyWord = {
  text: string
  meaning?: string
  description?: string
  signId?: number
  videoUrl?: string
  related?: string[]
}

export const sentenceScenes = sceneData as SentenceScene[]

export function getSentenceScene(id: string) {
  const scene = sentenceScenes.find((entry) => entry.id === id)
  return scene ? buildSentenceLesson(scene, 'sentence') : null
}

export function getSentenceDialogue(sceneId: string) {
  const dialogue = sentenceDialogues.find((entry) => entry.sceneId === sceneId)
  if (!dialogue) return null
  return buildSentenceLesson({
    title: dialogue.title,
    source: dialogue.source,
    wordNotes: dialogue.wordNotes,
    preparation: [],
    questions: dialogue.segments.map((segment) => ({ ...segment, part: dialogue.part })),
  }, 'dialogue')
}

export function buildSentenceLesson(scene: Omit<SentenceScene, 'id' | 'questions'> & { questions: LessonQuestion[] }, kind: 'sentence' | 'dialogue') {
  const notes = scene.wordNotes ?? {}
  const terms = new Set([
    ...scene.preparation,
    ...scene.questions.flatMap((question) => question.words),
    ...Object.values(notes).flatMap((note) => note?.related ?? []),
  ])
  const words: Record<string, StudyWord> = Object.fromEntries(Array.from(terms, (text) => {
    const { lookup, ...note } = notes[text] ?? {}
    const variants = findSignsByMeaning(lookup ?? text)
    const withVideo = variants.map((sign) => ({ sign, videoUrl: getSignVideoUrl(sign.id) })).find((entry) => entry.videoUrl)
    const sign = withVideo?.sign ?? variants[0]
    return [text, {
      text,
      ...note,
      signId: sign?.id,
      description: sign?.description,
      videoUrl: withVideo?.videoUrl,
    }]
  }))
  return {
    kind,
    title: scene.title,
    preparation: scene.preparation,
    questions: scene.questions.map((question) => {
      const source = sources[question.source ?? scene.source]
      return {
        ...question,
        sourceTitle: source.title,
        sourceUrl: `https://www.bilibili.com/video/${source.bvid}/?p=${question.part}&t=${Math.floor(question.start)}`,
      }
    }),
    words,
  }
}

export type SentenceLesson = NonNullable<ReturnType<typeof getSentenceScene>>
