import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { PrismaClient } from '@/generated/prisma/client'
import { getImageAbsolutePath } from '@/lib/signDb/service'
import { buildSentenceLesson } from '@/lib/sentences/library'
import { mainChapterLessonId, mainChapterSentenceId, sentenceChapters } from '@/lib/sentences/chapters'

export async function installThemedChapters(db: PrismaClient) {
  const chapters = sentenceChapters.map((chapter) => ({
    chapter,
    lessons: chapter.units.map((unit, lessonOrder) => {
      const id = mainChapterLessonId(chapter, unit.id)
      const lesson = buildSentenceLesson(unit, 'sentence')
      const terms = unit.preparation.map((text) => {
        const word = lesson.words[text]
        if (!word.signId || !getImageAbsolutePath(word.signId)) throw new Error(`Missing image for ${unit.id} / ${text}`)
        return { text, path: `/api/signs/image/${word.signId}`, explanation: [word.meaning, word.description].filter(Boolean).join('\n') }
      })
      if (terms.length < 4 || new Set(terms.map((term) => term.path)).size !== terms.length) {
        throw new Error(`Expected at least four distinct signs for ${unit.id}`)
      }
      const words = (['sign2word', 'word2sign'] as const).flatMap((type, round) =>
        terms.map((term, index) => {
          const distractors = [...terms.slice(index + 1), ...terms.slice(0, index)].slice(0, 3)
          const order = round * terms.length + index
          const answerIndex = (index + lessonOrder + round * 2) % 4
          const choices = [...distractors]
          choices.splice(answerIndex, 0, term)
          const showWord = type === 'word2sign'
          return {
            id: `${id}-${type}-${index + 1}`, order, type,
            promptText: showWord ? term.text : null,
            media: showWord ? null : { kind: 'image', path: term.path },
            choicesJson: JSON.stringify(choices.map((choice) => showWord ? choice.path : choice.text)),
            answerIndex, explanation: term.explanation,
          }
        }),
      )
      const sentences = unit.questions.map((question, index) => {
        const path = `/sentence-clips/${question.file}`
        const answerIndex = question.options.indexOf(question.answers[0])
        if (answerIndex < 0 || !existsSync(join(process.cwd(), 'public', path))) {
          throw new Error(`Missing clip or answer for ${unit.id} / ${question.file}`)
        }
        return {
          id: mainChapterSentenceId(id, question.file), order: words.length + index,
          type: 'sentence-meaning', promptText: question.prompt, media: { kind: 'video', path },
          choicesJson: JSON.stringify(question.options), answerIndex, explanation: question.explanation,
        }
      })
      return { id, title: unit.title, order: lessonOrder + 1, questions: [...words, ...sentences] }
    }),
  }))

  for (const { chapter, lessons } of chapters) {
    if (lessons.reduce((total, lesson) => total + lesson.questions.length, 0) < 20) {
      throw new Error(`Not enough questions for the chapter exam: ${chapter.id}`)
    }
    for (const overview of [chapter.advanced, ...chapter.advancedAlternatives ?? []]) {
      if (!existsSync(join(process.cwd(), 'public', 'sentence-clips', overview.file))) {
        throw new Error(`Missing full dialogue: ${overview.file}`)
      }
    }
  }

  await db.$transaction(async (tx) => {
    for (const { chapter, lessons } of chapters) {
      const unit = { title: chapter.title, order: chapter.order, description: chapter.description, iconKey: chapter.id === 'hospital' ? 'medical' : chapter.id }
      await tx.unit.upsert({ where: { id: chapter.mainUnitId }, create: { id: chapter.mainUnitId, ...unit }, update: unit })
      for (const { id, title, order, questions } of lessons) {
        const lesson = { unitId: chapter.mainUnitId, title, order, kind: 'themed' }
        await tx.lesson.upsert({ where: { id }, create: { id, ...lesson }, update: lesson })
        for (const { id: questionId, media, ...question } of questions) {
          const mediaId = media ? `${questionId}-media` : null
          if (mediaId && media) await tx.media.upsert({ where: { id: mediaId }, create: { id: mediaId, ...media }, update: media })
          const data = { ...question, lessonId: id, promptMediaId: mediaId }
          await tx.question.upsert({ where: { id: questionId }, create: { id: questionId, ...data }, update: data })
        }
      }
    }
  }, { timeout: 30000 })

  return chapters.map(({ chapter, lessons }) => ({
    chapter: chapter.title, lessons: lessons.length, questions: lessons.reduce((sum, lesson) => sum + lesson.questions.length, 0),
  }))
}
