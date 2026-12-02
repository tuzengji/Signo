import { notFound, redirect } from 'next/navigation'
import { SentencePractice } from '@/components/sentences/SentencePractice'
import { mainChapterHref, sentenceChapters } from '@/lib/sentences/chapters'
import { getSentenceScene } from '@/lib/sentences/library'

export default async function SentenceScenePage({ params }: { params: Promise<{ sceneId: string }> }) {
  const { sceneId } = await params
  const chapter = sentenceChapters.find((entry) => entry.coveredScenes.includes(sceneId))
  if (chapter) redirect(mainChapterHref(chapter))
  const lesson = getSentenceScene(sceneId)
  if (!lesson) notFound()
  return <SentencePractice key={sceneId} lesson={lesson} />
}
