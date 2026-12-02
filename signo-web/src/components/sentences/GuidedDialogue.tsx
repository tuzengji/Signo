'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { SentencePractice } from './SentencePractice'
import { Button } from '@/components/ui/button'
import { Riso, Scribble } from '@/components/ui/Riso'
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
    <div className="stack rise">
      <Link href={chapterHref} className="text-link back-link"><Riso name="arrowLeft" size={18} plain /> {chapterTitle}章</Link>
      <header>
        <h1 className="page-title">{overview.title}<Scribble draw /></h1>
        <p className="page-lead">进阶选修 · {overview.durationLabel}</p>
      </header>
      <section className="stack">
        <h2 className="section-title">先看完整对话</h2>
        <p className="muted">先试着看出两个人大概在聊什么。看懂一点就可以开始逐句学。</p>
        <div className="clip">
          <video ref={video} src={withBasePath(`/sentence-clips/${overview.file}`)} aria-label="完整手语对话视频" controls playsInline muted
            preload="metadata" onError={() => setMediaError(true)} />
          <div className="btn-row">
            <Button type="button" variant="ink" size="sm" onClick={() => replay(1)}><Riso name="replay" size={18} plain /> 重播</Button>
            <Button type="button" variant="ink" size="sm" onClick={() => replay(0.75)}><Riso name="clock" size={18} plain /> 慢速重播 0.75×</Button>
          </div>
          {mediaError && <p role="status" className="notice">视频暂时无法播放，请重试。</p>}
        </div>
      </section>
      <hr className="rule" />
      <section className="stack">
        <h2 className="section-title">{overview.prompt}</h2>
        <div className="choices" aria-label="对话大意选项">
          {overview.options.map((option) => (
            <button key={option} type="button" aria-pressed={choice === option} disabled={checked}
              className={cn('choice', choice === option ? (checked ? (option === overview.answer ? 'is-correct' : 'is-wrong') : 'is-picked') : checked && (option === overview.answer ? 'is-correct' : 'is-dim'))}
              onClick={() => setChoice(option)}><span className="choice-text">{option}</span></button>
          ))}
        </div>
        {checked ? (
          <div role="status" className={cn('feedback', choice === overview.answer ? 'feedback--good' : 'feedback--bad')}>
            <p className="feedback-head">
              <span className="feedback-mark"><Riso name={choice === overview.answer ? 'check' : 'bulb'} size={20} plain /></span>
              <span>{choice === overview.answer ? '答对了' : `正确答案是「${overview.answer}」`}</span>
            </p>
            <p className="feedback-text">{overview.explanation}</p>
          </div>
        ) : <Button type="button" className="btn--block" disabled={!choice} onClick={() => {
          video.current?.pause()
          setChecked(true)
        }}>查看大意</Button>}
        <Button type="button" variant={checked ? 'primary' : 'ink'} className="btn--block" onClick={() => setStudying(true)}>
          {checked ? '开始逐句学习' : '直接逐句学习'}
        </Button>
      </section>
    </div>
  )
}
