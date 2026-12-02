import { notFound, redirect } from 'next/navigation'
import { SentencePractice } from '@/components/sentences/SentencePractice'
import { getSentenceChapter, sentenceChapters } from '@/lib/sentences/chapters'
import { getSentenceDialogue } from '@/lib/sentences/library'

export const metadata = { title: '长对话 · 手诺' }

export default async function SentenceDialoguePage({ params }: { params: Promise<{ sceneId: string }> }) {
  const { sceneId } = await params
  const chapter = getSentenceChapter(sceneId)
  if (chapter) redirect(`/learn/dialogues/${chapter.id}`)
  const owner = sentenceChapters.find((entry) => [entry.advanced, ...entry.advancedAlternatives ?? []]
    .some((overview) => overview.dialogueId === sceneId))
  if (owner) redirect(`/learn/dialogues/${owner.id}?dialogue=${sceneId}`)
  const lesson = getSentenceDialogue(sceneId)
  if (!lesson) notFound()
  return <SentencePractice key={sceneId} lesson={lesson} />
}
