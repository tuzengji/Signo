'use client'

import Image from '@/components/ui/AppImage'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { SignMediaPair } from '@/components/learn/SignMediaPair'
import { Button, buttonClass } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'
import { withBasePath } from '@/lib/basePath'
import type { SentenceLesson, StudyWord } from '@/lib/sentences/library'

type Question = SentenceLesson['questions'][number]
type PracticeMode = 'classic' | 'guided'
type LessonLink = { href: string; label: string }

const sectionTitle = 'word-links-title'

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

  return <div className="stack rise practice" ref={focus} tabIndex={-1}>
    <div className="practice-top">
      <Link href={back?.href ?? '/sentences'} className="text-link back-link"><Riso name="arrowLeft" size={18} plain /> {back?.label ?? '情景句子'}</Link>
      <span className="small muted">{lesson.title}{word ? ` · 词汇 ${step + 1} / ${wordCount}` : question ? ` · ${questionLabel} ${questionIndex + 1} / ${lesson.questions.length}` : ''}</span>
    </div>
    <div className="meter" role="progressbar" aria-label="学习进度" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}>
      <span className="meter-fill" style={{ width: `${total ? (step / total) * 100 : 0}%` }} />
    </div>
    <div className="stack practice-body" key={step}>
      {word ? <>
        <h1 className="practice-title">{word.text}</h1>
        <WordDetails key={word.text} word={word} />
        <Button type="button" className="btn--block" onClick={() => setStep(step + 1)}>{step + 1 === wordCount ? '开始句子练习' : '下一个词'}</Button>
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
        <div className="finish finish--inline">
          <Riso name="leaf" size={64} className="bob" />
          <h1 className="finish-title">{guided ? '选修对话学完了' : '练习完成'}</h1>
          {!guided && <p className="finish-note">答对 <span className="num">{results.filter(Boolean).length} / {lesson.questions.length}</span> 题。</p>}
        </div>
        {next && <Link href={next.href} className={buttonClass('primary', 'md', 'btn--block')}>{next.label} <Riso name="arrowRight" size={18} plain /></Link>}
        <Button type="button" variant={next ? 'ink' : 'primary'} className="btn--block" onClick={() => { setResults([]); setStep(0) }}>{guided ? '再逐句学一遍' : '再练一次'}</Button>
      </>}
    </div>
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
  return <dialog ref={dialog} aria-labelledby={labelId} onClose={onClose} className="sheet"
    onClick={(event) => { if (event.target === dialog.current) dialog.current?.close() }}>
    <div className="sheet-head">
      <h2 id={labelId}>{title}</h2>
      <button type="button" className="icon-btn" aria-label={closeLabel} onClick={() => dialog.current?.close()}><Riso name="cross" size={18} plain /></button>
    </div>
    {children}
  </dialog>
}

function WordDetails({ word }: { word: StudyWord }) {
  const [zoom, setZoom] = useState(false)
  const image = word.signId ? `/api/signs/image/${word.signId}` : null
  const label = `${word.text}的手语图示`
  return <div className="stack word-details">
    {word.meaning && <p className="feedback-text">{word.meaning}</p>}
    {image && <SignMediaPair videoUrl={word.videoUrl}>
      <button type="button" onClick={() => setZoom(true)} className="zoom-btn" aria-label={`放大${label}`}>
        <span className="sign-frame"><Image unoptimized src={image} alt={label} fill sizes="(max-width: 480px) 90vw, 400px" /></span>
        <span className="zoom-hint"><Riso name="search" size={16} plain /> 放大图示</span>
      </button>
    </SignMediaPair>}
    {word.description && <div>
      <h2 className={sectionTitle}>动作说明</h2>
      <p className="feedback-text">{word.description}</p>
    </div>}
    {image && zoom && <Modal title={label} labelId="sentence-image-title" closeLabel="关闭图示" onClose={() => setZoom(false)}>
      <Image unoptimized src={image} alt={label} width={640} height={460} className="zoom-image" />
    </Modal>}
  </div>
}

export function WordLinks({ title, words, onWord }: { title: string; words: string[]; onWord: (text: string) => void }) {
  return <section className="word-links">
    <h3 className={sectionTitle}>{title}</h3>
    <div className="word-links-list">
      {words.map((text) => <button key={text} type="button" className="chip" onClick={() => onWord(text)}>{text}</button>)}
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
    {lines && <section className="stack">
      <h3 className={sectionTitle}>逐句学习</h3>
      <ol className="lines">
        {lines.map((line, index) => <li key={line.from} className="line">
          <div className="line-head">
            <span className="tag tag--leaf">第 {index + 1} 句 · {line.speaker}</span>
            <div className="btn-row">
              <Button type="button" size="sm" variant="ink" onClick={() => replay(1, line)}><Riso name="replay" size={16} plain /> 重播第 {index + 1} 句</Button>
              {guided && <Button type="button" size="sm" variant="ink" aria-label={`慢速重播第 ${index + 1} 句`} onClick={() => replay(0.75, line)}>0.75×</Button>}
            </div>
          </div>
          <p className="line-text">{line.text}</p>
          <p className="small muted">{line.tip}</p>
        </li>)}
      </ol>
    </section>}
    <WordLinks title={guided ? '这段对话中的词语' : '学习句中词语'} words={item.words} onWord={onWord} />
    <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="text-link small">原视频 · {item.sourceTitle}</a>
  </>

  return <>
    <h1 className="practice-title">{guided ? '逐句学习对话' : lines ? '看这段手语对话' : item.prompt ?? '看手语，拼出句意'}</h1>
    <div className="clip">
      <video ref={video} aria-label={lines ? '本段手语对话视频' : '手语题目视频'} src={withBasePath(`/sentence-clips/${item.file}`)} controls playsInline muted preload="metadata" onError={() => setMediaError(true)}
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
      <div className="btn-row">
        <Button type="button" size="sm" variant="ink" onClick={() => replay(1)}><Riso name="replay" size={18} plain /> 重播</Button>
        <Button type="button" size="sm" variant="ink" onClick={() => replay(0.75)}><Riso name="clock" size={18} plain /> 慢速重播 0.75×</Button>
      </div>
      {mediaError && <p role="status" className="notice">视频暂时无法播放，请重试。</p>}
    </div>
    {guided ? <>
      <div className="context">
        <h2 className="context-label">这段在说什么</h2>
        <p className="context-text">{item.explanation}</p>
      </div>
      {teaching}
      <Button type="button" className="btn--block" onClick={() => onNext()}>{last ? '完成选修' : '学习下一段'}</Button>
    </> : <>
    {lines && <h2 className="section-title">{item.prompt}</h2>}
    {tiles && <div aria-label="已选词语" className="tray">
      {!picked.length && <span className="small muted">按顺序点击下方词块</span>}
      {picked.map((i) => <button key={i} type="button" className="chip is-on" disabled={graded} onClick={() => setPicked(picked.filter((index) => index !== i))}>{item.options[i]}</button>)}
    </div>}
    <div aria-label={tiles ? '词块' : '句意选项'} className={tiles ? 'word-links-list' : 'choices'}>
      {item.options.map((option, i) => tiles
        ? <button key={i} type="button" className={cn('chip chip--tile', picked.includes(i) && 'is-used')}
          disabled={graded || picked.includes(i)} aria-pressed={picked.includes(i)}
          onClick={() => setPicked([...picked, i])}>{option}</button>
        : <button key={i} type="button" className={cn('choice', picked.includes(i) && (graded ? (correct ? 'is-correct' : 'is-wrong') : 'is-picked'), graded && !picked.includes(i) && 'is-dim')}
          disabled={graded} aria-pressed={picked.includes(i)}
          onClick={() => setPicked([i])}><span className="choice-text">{option}</span></button>)}
    </div>
    {graded ? <>
      <section className={cn('feedback', correct ? 'feedback--good' : 'feedback--bad')}>
        <h2 tabIndex={-1} ref={outcome} className="feedback-head">
          <span className="feedback-mark"><Riso name={correct ? 'check' : 'cross'} size={20} plain /></span>
          {correct ? '答对了' : '答错了'}
        </h2>
        <dl className="answers">
          <Answer label="你的答案">{given}</Answer>
          {tiles ? <Answer label="正确答案 · 视频中的完整句子">{translation}</Answer> : <>
            <Answer label="正确答案">{item.answers[0]}</Answer>
            {translation && <Answer label="视频中的完整句子">{translation}</Answer>}
          </>}
          <Answer label="句意解释">{item.explanation}</Answer>
        </dl>
        {teaching}
      </section>
      <Button type="button" className="btn--block" onClick={() => onNext(correct)}>{last ? '查看结果' : lines ? '下一段' : '下一题'}</Button>
    </> : <Button type="button" className="btn--block" disabled={!picked.length} onClick={check}>检查答案</Button>}
    </>}
  </>
}

function Answer({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="feedback-label">{label}</dt><dd>{children}</dd></div>
}
