import { notFound } from 'next/navigation'
import { GuidedDialogue } from '@/components/sentences/GuidedDialogue'
import { getSentenceChapter, mainChapterHref } from '@/lib/sentences/chapters'
import { getSentenceDialogue } from '@/lib/sentences/library'

export const metadata = { title: '进阶选修 · 手语多邻国' }

export default async function ChapterDialoguePage({ params, searchParams }: {
  params: Promise<{ chapterId: string }>
  searchParams: Promise<{ dialogue?: string }>
}) {
  const { chapterId } = await params
  const chapter = getSentenceChapter(chapterId)
  if (!chapter) notFound()
  const { dialogue } = await searchParams
  const overview = [chapter.advanced, ...chapter.advancedAlternatives ?? []]
    .find((entry) => dialogue ? entry.dialogueId === dialogue : entry === chapter.advanced)
  if (!overview) notFound()
  const lesson = getSentenceDialogue(overview.dialogueId ?? chapterId)
  if (!lesson) notFound()

  return <GuidedDialogue key={overview.file} lesson={lesson} overview={overview}
    chapterHref={mainChapterHref(chapter)} chapterTitle={chapter.title} />
}
