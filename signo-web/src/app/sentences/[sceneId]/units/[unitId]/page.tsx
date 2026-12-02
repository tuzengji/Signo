import { notFound, redirect } from 'next/navigation'
import { getSentenceChapter, mainChapterLessonId } from '@/lib/sentences/chapters'

export default async function SentenceUnitPage({ params }: { params: Promise<{ sceneId: string; unitId: string }> }) {
  const { sceneId, unitId } = await params
  const chapter = getSentenceChapter(sceneId)
  if (!chapter) notFound()
  if (!chapter.units.some((unit) => unit.id === unitId)) notFound()
  redirect(`/learn/${mainChapterLessonId(chapter, unitId)}`)
}
