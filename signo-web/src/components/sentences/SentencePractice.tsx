'use client'

import Image from '@/components/ui/AppImage'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { SignMediaPair } from '@/components/learn/SignMediaPair'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { withBasePath } from '@/lib/basePath'
import type { SentenceLesson, StudyWord } from '@/lib/sentences/library'

type Question = SentenceLesson['questions'][number]
type PracticeMode = 'classic' | 'guided'
type LessonLink = { href: string; label: string }

const sectionTitle = 'text-sm font-semibold text-ink'

export function SentencePractice({ lesson, mode = 'classic', back, next }: {
  lesson: SentenceLesson
  mode?: PracticeMode
  back?: LessonLink
  next?: LessonLink
}) {
  const [step, setStep] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const [selectedWord, setSelectedWord] = useState<string | null>(null)
  const focus = useRef<HTMLDivElement>(null)
  const wordCount = lesson.preparation.length
  const questionIndex = step - wordCount
  const total = wordCount + lesson.questions.length
  const word = step < wordCount ? lesson.words[lesson.preparation[step]] : undefined
  const question = lesson.questions[questionIndex]
  const guided = mode === 'guided'
  const questionLabel = lesson.kind === 'dialogue' ? '对话' : '句子'

  useEffect(() => {
    focus.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])

  return <div className="space-y-4 py-6 bloom-in" ref={focus} tabIndex={-1}>
    <div className="flex items-center justify-between gap-3 text-sm">
      <Link href={back?.href ?? '/sentences'} className="shrink-0 text-moss underline-offset-4 hover:underline">← {back?.label ?? '情景句子'}</Link>
      <span className="text-bark/75">{lesson.title}{word ? ` · 词汇 ${step + 1} / ${wordCount}` : question ? ` · ${questionLabel} ${questionIndex + 1} / ${lesson.questions.length}` : ''}</span>
    </div>
    <progress className="block h-2 w-full accent-moss" max={total} value={step} aria-label="学习进度" />
    <Card density="tight"><div className="space-y-4">
      {word ? <>
        <h1 className="brush-text text-2xl text-ink">{word.text}</h1>
        <WordDetails key={word.text} word={word} />
        <Button type="button" className="w-full" onClick={() => setStep(step + 1)}>{step + 1 === wordCount ? '开始句子练习' : '下一个词'}</Button>
      </> : question ? <SentenceExercise
        key={question.file}
        item={question}
        mode={mode}
        last={step + 1 === total}
        onWord={setSelectedWord}
        onNext={(correct) => {
          if (correct !== undefined) setResults([...results, correct])
          setStep(step + 1)
        }}
      /> : <>
        <h1 className="brush-text text-2xl text-ink">{guided ? '选修对话学完了' : '练习完成'}</h1>
        {!guided && <p className="text-bark/80">答对 {results.filter(Boolean).length} / {lesson.questions.length} 题。</p>}
        {next && <Link href={next.href} className="block rounded-btn bg-moss px-4 py-2.5 text-center text-cream hover:bg-moss/90">{next.label} →</Link>}
        <Button type="button" variant={next ? 'ink' : 'primary'} className="w-full" onClick={() => { setResults([]); setStep(0) }}>{guided ? '再逐句学一遍' : '再练一次'}</Button>
      </>}
    </div></Card>
    {selectedWord && <WordStudyModal word={selectedWord} dictionary={lesson.words} onClose={() => setSelectedWord(null)} />}
  </div>
}

export function WordStudyModal({ word, dictionary, onClose }: {
  word: string
  dictionary: Record<string, StudyWord>
  onClose: () => void
}) {
  const [wordPath, setWordPath] = useState([word])
  const openWord = dictionary[wordPath.at(-1) ?? '']
  if (!openWord) return null

  return <Modal title={`学习「${openWord.text}」`} labelId="sentence-word-title" closeLabel="关闭词语学习" onClose={onClose}>
    <WordDetails key={openWord.text} word={openWord} />
    {!!openWord.related?.length && <WordLinks title="相关词语" words={openWord.related} onWord={(text) => setWordPath([...wordPath, text])} />}
    {wordPath.length > 1 && <Button type="button" variant="ink" size="sm" onClick={() => setWordPath(wordPath.slice(0, -1))}>返回「{wordPath.at(-2)}」</Button>}
  </Modal>
}

function Modal({ title, labelId, closeLabel, onClose, children }: {
  title: string; labelId: string; closeLabel: string; onClose: () => void; children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])
  return <dialog ref={dialog} aria-labelledby={labelId} onClose={onClose} className="paper fixed inset-0 m-auto max-h-[85svh] w-[calc(100%-1.5rem)] max-w-[560px] space-y-4 overflow-y-auto rounded-2xl border border-moss/25 p-4 text-ink shadow-xl backdrop:bg-ink/55">
    <div className="flex items-start justify-between gap-3">
      <h2 id={labelId} className="brush-text text-xl">{title}</h2>
      <Button type="button" size="sm" variant="ink" onClick={() => dialog.current?.close()}>{closeLabel}</Button>
    </div>
    {children}
  </dialog>
}

function WordDetails({ word }: { word: StudyWord }) {
  const [zoom, setZoom] = useState(false)
  const image = word.signId ? `/api/signs/image/${word.signId}` : null
  const label = `${word.text}的手语图示`
  return <div className="space-y-3">
    {word.meaning && <p className="text-sm leading-6 text-bark/85">{word.meaning}</p>}
    {image && <SignMediaPair videoUrl={word.videoUrl}>
      <button type="button" onClick={() => setZoom(true)} className="w-full overflow-hidden rounded-xl border border-moss/20 bg-white p-2 text-sm text-moss focus-visible:outline-2 focus-visible:outline-moss">
        <Image unoptimized src={image} alt={label} width={400} height={240} className="h-36 w-full object-contain" />
        <span>放大图示</span>
      </button>
    </SignMediaPair>}
    {word.description && <div className="space-y-1">
      <h2 className={sectionTitle}>动作说明</h2>
      <p className="whitespace-pre-line text-sm leading-6 text-bark/85">{word.description}</p>
    </div>}
    {image && zoom && <Modal title={label} labelId="sentence-image-title" closeLabel="关闭图示" onClose={() => setZoom(false)}>
      <Image unoptimized src={image} alt={label} width={640} height={460} className="max-h-[68svh] w-full rounded-xl bg-white object-contain" />
    </Modal>}
  </div>
}

export function WordLinks({ title, words, onWord }: { title: string; words: string[]; onWord: (text: string) => void }) {
  return <section className="space-y-2">
    <h3 className={sectionTitle}>{title}</h3>
    <div className="flex flex-wrap gap-2">
      {words.map((text) => <Button key={text} type="button" variant="ink" size="sm" onClick={() => onWord(text)}>{text}</Button>)}
    </div>
  </section>
}

function SentenceExercise({ item, mode, last, onWord, onNext }: {
  item: Question; mode: PracticeMode; last: boolean; onWord: (word: string) => void; onNext: (correct?: boolean) => void
}) {
  const [picked, setPicked] = useState<number[]>([])
  const [correct, setCorrect] = useState<boolean | null>(null)
  const [mediaError, setMediaError] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const outcome = useRef<HTMLHeadingElement>(null)
  const lineEnd = useRef<number | null>(null)
  const frameCallback = useRef<number | null>(null)
  const lines = 'lines' in item ? item.lines : undefined
  const translation = 'translation' in item ? item.translation : undefined
  const guided = mode === 'guided'
  const tiles = !item.prompt
  const given = picked.map((i) => item.options[i]).join('')
  const graded = correct !== null

  useEffect(() => {
    if (graded) outcome.current?.focus()
  }, [graded])

  useEffect(() => {
    const clip = video.current
    return () => {
      if (frameCallback.current !== null) clip?.cancelVideoFrameCallback(frameCallback.current)
    }
  }, [])

  function replay(rate: number, line?: { from: number; to: number }) {
    const clip = video.current
    if (!clip) return
    setMediaError(false)
    if (clip.error) clip.load()
    if (frameCallback.current !== null) {
      clip.cancelVideoFrameCallback(frameCallback.current)
      frameCallback.current = null
    }
    lineEnd.current = line?.to ?? null
    clip.playbackRate = rate
    clip.currentTime = line?.from ?? 0
    if (line) clip.scrollIntoView({ block: 'center' })
    if (line && typeof clip.requestVideoFrameCallback === 'function') {
      const watchEnd: VideoFrameRequestCallback = (_, frame) => {
        frameCallback.current = null
        if (lineEnd.current === null) return
        if (!clip.seeking && frame.mediaTime >= line.to - 0.021) {
          lineEnd.current = null
          clip.pause()
          return
        }
        frameCallback.current = clip.requestVideoFrameCallback(watchEnd)
      }
      frameCallback.current = clip.requestVideoFrameCallback(watchEnd)
    }
    void clip.play().catch((error: DOMException) => { if (error.name !== 'AbortError') setMediaError(true) })
  }

  function check() {
    if (graded || !picked.length) return
    video.current?.pause()
    setCorrect(item.answers.includes(given))
  }

  const teaching = <>
    {lines && <section className="space-y-2">
      <h3 className={sectionTitle}>逐句学习</h3>
      <ol className="space-y-2">
        {lines.map((line, index) => <li key={line.from} className="space-y-1.5 rounded-xl border border-bark/15 bg-cream/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-moss">第 {index + 1} 句 · {line.speaker}</span>
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="sm" variant="ink" onClick={() => replay(1, line)}>重播第 {index + 1} 句</Button>
              {guided && <Button type="button" size="sm" variant="ink" aria-label={`慢速重播第 ${index + 1} 句`} onClick={() => replay(0.75, line)}>0.75×</Button>}
            </div>
          </div>
          <p className="text-sm font-medium leading-6 text-ink">{line.text}</p>
          <p className="text-[13px] leading-6 text-bark/85">{line.tip}</p>
        </li>)}
      </ol>
    </section>}
    <WordLinks title={guided ? '这段对话中的词语' : '学习句中词语'} words={item.words} onWord={onWord} />
    <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="inline-block text-xs leading-5 text-moss underline underline-offset-4">原视频 · {item.sourceTitle}</a>
  </>

  return <>
    <h1 className="brush-text text-xl text-ink">{guided ? '逐句学习对话' : lines ? '看这段手语对话' : item.prompt ?? '看手语，拼出句意'}</h1>
    <video ref={video} aria-label={lines ? '本段手语对话视频' : '手语题目视频'} className="aspect-video w-full rounded-xl bg-black object-contain" src={withBasePath(`/sentence-clips/${item.file}`)} controls playsInline muted preload="metadata" onError={() => setMediaError(true)}
      onTimeUpdate={(event) => {
        const clip = event.currentTarget
        const end = lineEnd.current
        if (end !== null && !clip.seeking && clip.currentTime >= end + (frameCallback.current === null ? 0 : 0.09)) {
          lineEnd.current = null
          clip.pause()
          clip.currentTime = Math.max(0, end - 0.034)
        }
      }}
    />
    <div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" variant="ink" onClick={() => replay(1)}>重播</Button>
      <Button type="button" size="sm" variant="ink" onClick={() => replay(0.75)}>慢速重播 0.75×</Button>
    </div>
    {mediaError && <p role="status" className="text-sm text-bark">视频暂时无法播放，请重试。</p>}
    {guided ? <>
      <div className="rounded-xl border border-moss/30 bg-moss/10 p-3">
        <h2 className={sectionTitle}>这段在说什么</h2>
        <p className="mt-1 text-sm leading-6 text-bark/85">{item.explanation}</p>
      </div>
      {teaching}
      <Button type="button" className="w-full" onClick={() => onNext()}>{last ? '完成选修' : '学习下一段'}</Button>
    </> : <>
    {lines && <h2 className="font-semibold text-ink">{item.prompt}</h2>}
    {tiles && <div aria-label="已选词语" className="flex min-h-14 flex-wrap items-center gap-2 rounded-xl border border-dashed border-moss/55 px-2.5 py-2">
      {!picked.length && <span className="text-sm text-bark/70">按顺序点击下方词块</span>}
      {picked.map((i) => <Button key={i} type="button" variant="ink" size="sm" disabled={graded} onClick={() => setPicked(picked.filter((index) => index !== i))}>{item.options[i]}</Button>)}
    </div>}
    <div aria-label={tiles ? '词块' : '句意选项'} className={tiles ? 'flex flex-wrap gap-2' : 'grid gap-2'}>
      {item.options.map((option, i) => <Button key={i} type="button" size={tiles ? 'sm' : 'md'} variant="ink"
        className={cn(!tiles && 'h-auto min-h-10 justify-start py-2 text-left leading-5', picked.includes(i) && 'border-moss bg-moss/15')}
        disabled={graded || (tiles && picked.includes(i))} aria-pressed={picked.includes(i)}
        onClick={() => setPicked(tiles ? [...picked, i] : [i])}>{option}</Button>)}
    </div>
    {graded ? <>
      <section className={cn('space-y-3 rounded-xl border p-3', correct ? 'border-moss/40 bg-moss/10' : 'border-ochre/40 bg-ochre/10')}>
        <h2 tabIndex={-1} ref={outcome} className="font-semibold text-ink">{correct ? '答对了' : '答错了'}</h2>
        <dl className="space-y-2 text-sm leading-6 text-ink">
          <Answer label="你的答案">{given}</Answer>
          {tiles ? <Answer label="正确答案 · 视频中的完整句子">{translation}</Answer> : <>
            <Answer label="正确答案">{item.answers[0]}</Answer>
            {translation && <Answer label="视频中的完整句子">{translation}</Answer>}
          </>}
          <Answer label="句意解释">{item.explanation}</Answer>
        </dl>
        {teaching}
      </section>
      <Button type="button" className="w-full" onClick={() => onNext(correct)}>{last ? '查看结果' : lines ? '下一段' : '下一题'}</Button>
    </> : <Button type="button" className="w-full" disabled={!picked.length} onClick={check}>检查答案</Button>}
    </>}
  </>
}

function Answer({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="text-xs font-semibold text-bark/80">{label}</dt><dd>{children}</dd></div>
}
