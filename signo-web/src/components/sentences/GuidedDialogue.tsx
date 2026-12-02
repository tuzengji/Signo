'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { SentencePractice } from './SentencePractice'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { DialogueOverview } from '@/lib/sentences/chapters'
import type { SentenceLesson } from '@/lib/sentences/library'
import { cn } from '@/lib/utils'
import { withBasePath } from '@/lib/basePath'

export function GuidedDialogue({ chapterHref, chapterTitle, overview, lesson }: {
  chapterHref: string
  chapterTitle: string
  overview: DialogueOverview
  lesson: SentenceLesson
}) {
  const [choice, setChoice] = useState<string>()
  const [checked, setChecked] = useState(false)
  const [studying, setStudying] = useState(false)
  const [mediaError, setMediaError] = useState(false)
  const video = useRef<HTMLVideoElement>(null)

  if (studying) {
    return <SentencePractice lesson={lesson} mode="guided"
      back={{ href: chapterHref, label: `${chapterTitle}章` }}
      next={{ href: chapterHref, label: `返回${chapterTitle}章` }} />
  }

  function replay(speed: number) {
    const clip = video.current
    if (!clip) return
    setMediaError(false)
    if (clip.error) clip.load()
    clip.playbackRate = speed
    clip.currentTime = 0
    void clip.play().catch((error: DOMException) => { if (error.name !== 'AbortError') setMediaError(true) })
  }

  return (
    <div className="space-y-4 py-6 bloom-in">
      <Link href={chapterHref} className="text-sm text-moss underline-offset-4 hover:underline">← {chapterTitle}章</Link>
      <header>
        <h1 className="brush-text text-[28px] text-ink">{overview.title}</h1>
        <p className="mt-1.5 text-sm text-bark/80">进阶选修 · {overview.durationLabel}</p>
      </header>
      <Card density="tight" className="[&>div]:space-y-3">
        <h2 className="brush-text text-xl text-ink">先看完整对话</h2>
        <p className="text-sm leading-6 text-bark/85">先试着看出两个人大概在聊什么。看懂一点就可以开始逐句学。</p>
        <video ref={video} className="aspect-video w-full rounded-xl bg-black object-contain"
          src={withBasePath(`/sentence-clips/${overview.file}`)} aria-label="完整手语对话视频" controls playsInline muted
          preload="metadata" onError={() => setMediaError(true)} />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ink" size="sm" onClick={() => replay(1)}>重播</Button>
          <Button type="button" variant="ink" size="sm" onClick={() => replay(0.75)}>慢速重播 0.75×</Button>
        </div>
        {mediaError && <p role="status" className="text-sm text-bark">视频暂时无法播放，请重试。</p>}
      </Card>
      <Card density="tight" className="[&>div]:space-y-3">
        <h2 className="font-semibold text-ink">{overview.prompt}</h2>
        <div className="grid gap-2" aria-label="对话大意选项">
          {overview.options.map((option) => (
            <Button key={option} type="button" variant="ink" aria-pressed={choice === option} disabled={checked}
              className={cn('h-auto min-h-10 justify-start py-2 text-left leading-5', choice === option && 'border-moss bg-moss/15')}
              onClick={() => setChoice(option)}>{option}</Button>
          ))}
        </div>
        {checked ? (
          <div role="status" className="space-y-1 rounded-xl border border-moss/30 bg-moss/10 p-3 text-sm leading-6 text-ink">
            <p className="font-semibold">{choice === overview.answer ? '答对了' : `正确答案是「${overview.answer}」`}</p>
            <p>{overview.explanation}</p>
          </div>
        ) : <Button type="button" className="w-full" disabled={!choice} onClick={() => {
          video.current?.pause()
          setChecked(true)
        }}>查看大意</Button>}
        <Button type="button" variant={checked ? 'primary' : 'ink'} className="w-full" onClick={() => setStudying(true)}>
          {checked ? '开始逐句学习' : '直接逐句学习'}
        </Button>
      </Card>
    </div>
  )
}
