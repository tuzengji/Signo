'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import Image from '@/components/ui/AppImage'
import { SignMediaPair } from '@/components/learn/SignMediaPair'
import Link from 'next/link'
import { Riso } from '@/components/ui/Riso'
import { Button } from '@/components/ui/button'
import { DifficultyPicker, DIFFICULTY_ICON } from './DifficultyPicker'
import { pkDifficulty, type PkDifficulty } from '@/lib/pk/difficulty'
import { ActivityRound, answerActivity, nextActivityQuestion, activityScores } from '@/lib/pk/activity'
import { ACTIVITY_LIMITS, DEFAULT_ACTIVITY_COUNT } from '@/lib/pk/activityConfig'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'signo.activity.round.v1'
const subscribe = () => () => {}

function restoredRound(): ActivityRound | null {
  try {
    const parsed = ActivityRound.safeParse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
    return parsed.success ? parsed.data : null
  } catch { return null }
}

export function ActivityPanel() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false)
  return hydrated ? <ActivityClient /> : <div className="stack" aria-busy="true"><p className="muted">正在准备现场活动…</p><div className="skeleton" style={{ height: 220 }} /></div>
}

function ActivityClient() {
  const [round, setRound] = useState<ActivityRound | null>(restoredRound)
  const [difficulty, setDifficulty] = useState<PkDifficulty>(round?.difficulty ?? 'seedling')
  const [count, setCount] = useState(String(round?.questions.length ?? DEFAULT_ACTIVITY_COUNT))
  const countValue = Number(count)
  const countLimit = ACTIVITY_LIMITS[difficulty]
  const validCount = count.trim() !== '' && Number.isInteger(countValue) && countValue >= 1 && countValue <= countLimit
  const [style, setStyle] = useState<'together'|'relay'>(round?.style ?? 'relay')
  const [names, setNames] = useState<[string,string]>(round?.names ?? ['小芽队','绿叶队'])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [zoom, setZoom] = useState(false)
  const screen = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    try { if (round) localStorage.setItem(STORAGE_KEY, JSON.stringify(round)); else localStorage.removeItem(STORAGE_KEY) } catch {}
  }, [round])
  useEffect(() => { if (zoom && dialog.current && !dialog.current.open) dialog.current.showModal() }, [zoom])

  async function start() {
    if (busy || !validCount) return
    setBusy(true); setError(null)
    try {
      const response = await appFetch('/api/pk/activity', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({difficulty,count:countValue}) })
      if (!response.ok) throw new Error('load failed')
      const data = await response.json()
      const prepared = ActivityRound.parse({ difficulty, style, names:names.map((name,index)=>name.trim() || (index ? '绿叶队' : '小芽队')),
        questions:data.questions, index:0, answers:[], finished:false })
      setRound(prepared); setLeaving(false)
    } catch { setError('题目暂时没准备好，请检查连接后再试一次。') }
    finally { setBusy(false) }
  }
  async function exit() {
    if (document.fullscreenElement) await document.exitFullscreen().catch(()=>{})
    setRound(null); setLeaving(false); setError(null)
  }
  async function fullscreen() {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await screen.current?.requestFullscreen() }
    catch { setError('当前窗口无法进入全屏，可以直接使用大屏答题。') }
  }

  if (!round) return <div className="setup" data-testid="activity-setup">
    <div className="setup-main stack">
      <div>
        <span className="tag tag--leaf">现场活动 · 一台电脑就能玩</span>
        <h2 className="setup-title">一起猜一猜手语</h2>
        <p className="muted">投到大屏幕，或围坐一起。看图猜词，主持人点击答案；不用加好友，也不用每个人登录。</p>
      </div>
      <DifficultyPicker value={difficulty} onChange={setDifficulty} />
      <p className="small" style={{ color: 'var(--color-leaf-deep)' }}>{pkDifficulty(difficulty).audience}。第一次玩，推荐小树苗。</p>
    </div>
    <div className="setup-side stack">
      <fieldset className="fieldset">
        <legend className="legend">怎么一起玩</legend>
        <div className="options options--2">{([{key:'relay',label:'两队轮流',hint:'轮流作答，答对得 1 分'}, {key:'together',label:'一起猜词',hint:'大家讨论，一起揭晓'}] as const).map(option=><button key={option.key} type="button" aria-pressed={style===option.key} onClick={()=>setStyle(option.key)} className="option">
          <span className="option-title">{option.label}</span><span className="option-note">{option.hint}</span></button>)}</div>
        {style==='relay' && <div className="options options--2" style={{ marginTop: 16 }}>{names.map((name,index)=><label key={index} className="field"><span className="field-label">{index ? '第二队' : '第一队'}名称</span>
          <input value={name} maxLength={12} onChange={event=>setNames(previous=>index===0?[event.target.value,previous[1]]:[previous[0],event.target.value])} className="input" /></label>)}</div>}
      </fieldset>
      <div>
        <label htmlFor="activity-count" className="legend">这一轮玩几题</label>
        <div className="count-row"><input id="activity-count" type="number" inputMode="numeric" min={1} max={countLimit} step={1} value={count} onChange={event=>setCount(event.target.value)} aria-describedby="activity-count-hint" aria-invalid={!validCount} className="input num" /><span className="muted">题</span></div>
        <p id="activity-count-hint" className="small" style={{ marginTop: 8, color: validCount ? 'var(--color-ink-3)' : 'var(--color-heart-deep)' }}>{validCount?`可自定义 1–${countLimit} 题，每轮不重复；默认 ${DEFAULT_ACTIVITY_COUNT} 题。`:`请输入 1–${countLimit} 之间的整数。`}</p>
        {validCount && style==='relay' && countValue%2===1 && <p className="small muted">偶数题能让两队答题机会一样多。</p>}
      </div>
      <p className="notice">不计时 · 答错不扣分 · 可以揭晓后一起学。难度按词语的日常熟悉度逐步提高。</p>
      {error && <p role="alert" className="notice notice--bad">{error}</p>}
      <Button size="lg" className="btn--block" disabled={busy || !validCount} onClick={start} data-testid="activity-start">{busy?'正在准备题目…':<>开始这一轮 <Riso name="arrowRight" size={20} plain /></>}</Button>
    </div>
  </div>

  const level = pkDifficulty(round.difficulty)
  const scores = activityScores(round)
  const question = round.questions[round.index]
  const answered = round.answers.length > round.index
  const picked = round.answers[round.index]
  const correct = picked === question.answerIndex
  const finishedTitle = round.style==='together' ? '这一轮，大家一起完成了' : scores[0]===scores[1] ? '两队并肩，一起成长' : `${round.names[scores[0]>scores[1]?0:1]}，这轮领先！`

  return createPortal(<div ref={screen} className="stage activity-screen" data-testid="activity-screen">
    <div className="stage-inner">
      <header className="stage-head">
        <div>
          <p className="stage-brand">手诺 · 现场知识竞赛</p>
          <p className="stage-level"><Riso name={DIFFICULTY_ICON[level.key]} size={26} /> {level.label}<span className="muted">{round.finished?'本轮完成':<>第 <span className="num">{round.index+1} / {round.questions.length}</span> 题</>}</span></p>
        </div>
        <div className="btn-row"><Button variant="ink" size="sm" onClick={fullscreen}><Riso name="expand" size={16} plain /> 全屏 / 退出全屏</Button><Button variant="ghost" size="sm" onClick={()=>setLeaving(true)}>结束本轮</Button></div>
      </header>
      {leaving && <div role="alert" className="notice stage-confirm pop"><p>结束这一轮，返回活动设置？</p><div className="btn-row"><Button variant="ink" size="sm" onClick={()=>setLeaving(false)}>继续答题</Button><Button variant="heart" size="sm" onClick={exit}>结束并返回</Button></div></div>}
      {error && <p role="alert" className="notice notice--bad" style={{ marginTop: 12 }}>{error}</p>}
      <div className="scores">{(round.style==='relay'?round.names:['一起答对','已经见过']).map((name,index)=><div key={index} className={cn('score',round.style==='relay'&&!round.finished&&round.index%2===index&&'is-turn')} style={{ '--plate': index ? 'var(--color-sky)' : 'var(--color-butter)' } as React.CSSProperties}>
        <p className="score-name">{name}{round.style==='relay'&&!round.finished&&round.index%2===index&&<span className="tag tag--leaf">正在作答</span>}</p>
        <p className="score-value"><span className="num" key={round.style==='relay'?scores[index]:index===0?scores[0]:round.answers.length}>{round.style==='relay'?scores[index]:index===0?scores[0]:round.answers.length}</span><small>{round.style==='relay'?'分':'题'}</small></p></div>)}</div>
      {round.finished ? <section className="finish" data-testid="activity-result" style={{ maxWidth: 560, marginInline: 'auto' }}>
        <Riso name="tree" size={104} className="bob" /><h2 className="finish-title">{finishedTitle}</h2><p className="finish-note">{level.label} · {round.questions.length} 题 · 答对 {scores[0]+scores[1]} 题</p>
        <p className="muted">认出一个新词，就是今天的小收获。谢谢每一位参与的伙伴。</p>
        <div className="me-foot" style={{ width: '100%', marginTop: 12 }}><Button variant="ink" className="btn--block" onClick={exit}>换个难度</Button><Button className="btn--block" disabled={busy} onClick={start}>{busy?'正在准备…':'同难度再来一轮'}</Button></div>
      </section> : <>
        <div className="meter" style={{ marginBottom: 22 }}><span className="meter-fill" style={{width:`${round.answers.length/round.questions.length*100}%`}} /></div>
        <div className="stage-grid" key={round.index}>
          <div className="stage-figure"><SignMediaPair videoUrl={question.videoUrl}><button type="button" onClick={()=>setZoom(true)} aria-label="放大手语图" className="zoom-btn">
            <span className="sign-frame"><Image src={`/api/signs/image/${question.signId}`} alt="本题手语动作图" fill unoptimized priority sizes="(min-width: 768px) 48vw, 92vw" /></span></button></SignMediaPair><p className="small muted text-center" style={{ marginTop: 8 }}>看清动作，再选答案 · 点击图片可放大</p></div>
          <section className="stack"><div><h1 className="stage-title">这个手语，是什么意思？</h1><p className="muted" style={{ marginTop: 6 }}>{round.style==='relay'?`轮到${round.names[round.index%2]}，先讨论，再由主持人选择。`:'一起想一想，再请主持人选择。'}</p></div>
            <div className="choices choices--big">{question.choices.map((choice,index)=><button key={index} type="button" disabled={answered} onClick={()=>setRound(previous=>previous?answerActivity(previous,index):previous)} data-testid={`activity-choice-${index}`}
              className={cn('choice',answered&&(index===question.answerIndex?'is-correct':index===picked?'is-wrong':'is-dim'))}>
              <span className="choice-letter num">{String.fromCharCode(65+index)}</span><span className="choice-text">{choice}{answered&&index===question.answerIndex&&<small> · 正确答案</small>}</span></button>)}</div>
            {!answered ? <Button variant="ghost" className="btn--block" onClick={()=>setRound(previous=>previous?answerActivity(previous,null):previous)}><Riso name="eye" size={20} /> 先揭晓，一起学一遍</Button> : <div role="status" className={cn('feedback', picked!==null&&!correct?'feedback--bad':'feedback--good')} data-testid="activity-feedback">
              <p className="feedback-head"><span className="feedback-mark"><Riso name={picked===null?'bulb':correct?'check':'heart'} size={20} plain /></span>{picked===null?'一起认识这个词':correct?'答对了，给你一片掌声！':'没关系，我们又认识了一个词'}</p><p className="stage-answer">答案：{question.correctMeaning}{round.style==='relay'&&correct?' · +1 分':''}</p>
              <details className="fold"><summary>看看动作说明 <Riso name="chevronDown" size={16} plain className="unit-caret" /></summary><p className="feedback-text" style={{ marginTop: 8 }}>{question.explanation}</p><Link href={`/dictionary/${question.signId}`} target="_blank" rel="noreferrer" className="text-link">打开完整词条 <Riso name="external" size={16} plain /></Link></details>
              <Button size="lg" className="btn--block" onClick={()=>setRound(previous=>previous?nextActivityQuestion(previous):previous)} data-testid="activity-next">{round.index===round.questions.length-1?'看看本轮收获':<>下一题 <Riso name="arrowRight" size={20} plain /></>}</Button>
            </div>}
          </section>
        </div>
      </>}
    </div>
    {zoom&&<dialog ref={dialog} onCancel={()=>setZoom(false)} onClose={()=>setZoom(false)} className="sheet sheet--wide"><div className="sheet-head"><h2>本题手语动作图</h2><Button variant="ink" size="sm" onClick={()=>{dialog.current?.close();setZoom(false)}}>关闭大图</Button></div><div className="sign-frame" style={{ aspectRatio: 'auto', height: '70svh' }}><Image src={`/api/signs/image/${question.signId}`} alt="放大的本题手语动作图" fill unoptimized sizes="90vw" /></div></dialog>}
  </div>, document.body)
}
