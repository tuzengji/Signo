'use client'

import { appFetch } from '@/lib/basePath'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import Image from '@/components/ui/AppImage'
import { SignMediaPair } from '@/components/learn/SignMediaPair'
import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DifficultyPicker } from './DifficultyPicker'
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
  return hydrated ? <ActivityClient /> : <Card><p className="text-bark/60">正在准备现场活动…</p></Card>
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

  if (!round) return <Card className="space-y-5" data-testid="activity-setup">
    <div><span className="inline-block rounded-full bg-moss/10 px-3 py-1 text-[11px] text-moss">现场活动 · 一台电脑就能玩</span>
      <h2 className="brush-text mt-3 text-[24px] text-ink">一起猜一猜手语</h2>
      <p className="mt-1 text-[13px] leading-relaxed text-bark/65">投到大屏幕，或围坐一起。看图猜词，主持人点击答案；不用加好友，也不用每个人登录。</p>
    </div>
    <DifficultyPicker value={difficulty} onChange={setDifficulty} />
    <p className="text-[12px] text-moss">{pkDifficulty(difficulty).audience}。第一次玩，推荐小树苗。</p>
    <fieldset><legend className="mb-2 text-[14px] font-medium">怎么一起玩</legend>
      <div className="grid grid-cols-2 gap-2">{([{key:'relay',label:'两队轮流',hint:'轮流作答，答对得 1 分'}, {key:'together',label:'一起猜词',hint:'大家讨论，一起揭晓'}] as const).map(option=><button key={option.key} type="button" aria-pressed={style===option.key} onClick={()=>setStyle(option.key)} className={cn('rounded-xl border p-3 text-left',style===option.key?'border-moss bg-moss/10':'border-bark/20')}>
        <span className="block text-[14px]">{option.label}</span><span className="mt-1 block text-[11px] text-bark/65">{option.hint}</span></button>)}</div>
      {style==='relay' && <div className="mt-3 grid grid-cols-2 gap-3">{names.map((name,index)=><label key={index} className="text-[12px] text-bark/65">{index ? '第二队' : '第一队'}名称
        <input value={name} maxLength={12} onChange={event=>setNames(previous=>index===0?[event.target.value,previous[1]]:[previous[0],event.target.value])} className="mt-1 w-full rounded-xl border border-bark/20 bg-cream p-2 text-ink" /></label>)}</div>}
    </fieldset>
    <div><label htmlFor="activity-count" className="mb-2 block text-[14px] font-medium">这一轮玩几题</label>
      <div className="flex items-center gap-3"><input id="activity-count" type="number" inputMode="numeric" min={1} max={countLimit} step={1} value={count} onChange={event=>setCount(event.target.value)} aria-describedby="activity-count-hint" aria-invalid={!validCount} className="w-28 rounded-xl border border-bark/20 bg-cream p-3 text-ink" /><span className="text-[14px] text-bark/65">题</span></div>
      <p id="activity-count-hint" className={cn('mt-2 text-[12px]',validCount?'text-bark/60':'text-ochre')}>{validCount?`可自定义 1–${countLimit} 题，每轮不重复；默认 ${DEFAULT_ACTIVITY_COUNT} 题。`:`请输入 1–${countLimit} 之间的整数。`}</p>
      {validCount && style==='relay' && countValue%2===1 && <p className="mt-1 text-[12px] text-bark/60">偶数题能让两队答题机会一样多。</p>}
    </div>
    <p className="rounded-xl bg-oat p-3 text-[12px] leading-relaxed text-bark/65">不计时 · 答错不扣分 · 可以揭晓后一起学。难度按词语的日常熟悉度逐步提高。</p>
    {error && <p role="alert" className="text-[13px] text-ochre">{error}</p>}
    <Button size="lg" className="w-full" disabled={busy || !validCount} onClick={start} data-testid="activity-start">{busy?'正在准备题目…':'开始这一轮 →'}</Button>
  </Card>

  const level = pkDifficulty(round.difficulty)
  const scores = activityScores(round)
  const question = round.questions[round.index]
  const answered = round.answers.length > round.index
  const picked = round.answers[round.index]
  const correct = picked === question.answerIndex
  const finishedTitle = round.style==='together' ? '这一轮，大家一起完成了' : scores[0]===scores[1] ? '两队并肩，一起成长' : `${round.names[scores[0]>scores[1]?0:1]}，这轮领先！`

  return createPortal(<div ref={screen} className="activity-screen fixed inset-0 z-[60] overflow-y-auto bg-cream text-ink" data-testid="activity-screen">
    <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-8 sm:py-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-bark/15 pb-4">
        <div><p className="text-[12px] tracking-widest text-moss">手诺 · 现场知识竞赛</p><p className="mt-1 text-[16px] font-medium">{level.icon} {level.label}<span className="ml-3 text-[13px] text-bark/60">{round.finished?'本轮完成':`第 ${round.index+1} / ${round.questions.length} 题`}</span></p></div>
        <div className="flex gap-2"><Button variant="ink" size="sm" onClick={fullscreen}>全屏 / 退出全屏</Button><Button variant="ghost" size="sm" onClick={()=>setLeaving(true)}>结束本轮</Button></div>
      </header>
      {leaving && <div role="alert" className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ochre/40 bg-oat p-4"><p>结束这一轮，返回活动设置？</p><div className="flex gap-2"><Button variant="ink" onClick={()=>setLeaving(false)}>继续答题</Button><Button onClick={exit}>结束并返回</Button></div></div>}
      {error && <p role="alert" className="mt-3 text-ochre">{error}</p>}
      <div className="my-5 grid grid-cols-2 gap-3">{(round.style==='relay'?round.names:['一起答对','已经见过']).map((name,index)=><div key={index} className={cn('rounded-2xl border px-4 py-3',round.style==='relay'&&!round.finished&&round.index%2===index?'border-moss bg-moss/10':'border-bark/15 bg-white/50')}>
        <p className="truncate text-[14px] sm:text-[17px]">{name}{round.style==='relay'&&!round.finished&&round.index%2===index&&<span className="ml-2 text-[11px] text-moss">正在作答</span>}</p><p className="mt-1 text-2xl font-semibold text-moss sm:text-3xl">{round.style==='relay'?scores[index]:index===0?scores[0]:round.answers.length}<span className="ml-1 text-[12px] font-normal">{round.style==='relay'?'分':'题'}</span></p></div>)}</div>
      {round.finished ? <section className="mx-auto max-w-xl py-8 text-center" data-testid="activity-result">
        <span className="text-6xl" aria-hidden>🌳</span><h2 className="brush-text mt-5 text-[26px]">{finishedTitle}</h2><p className="mt-3 text-bark/65">{level.label} · {round.questions.length} 题 · 答对 {scores[0]+scores[1]} 题</p>
        <p className="mt-3 text-[14px] leading-relaxed text-bark/65">认出一个新词，就是今天的小收获。谢谢每一位参与的伙伴。</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="ink" onClick={exit}>换个难度</Button><Button disabled={busy} onClick={start}>{busy?'正在准备…':'同难度再来一轮'}</Button></div>
      </section> : <>
        <div className="mb-5 h-2 overflow-hidden rounded-full bg-bark/10"><div className="h-full rounded-full bg-moss transition-all" style={{width:`${round.answers.length/round.questions.length*100}%`}} /></div>
        <div className="grid items-start gap-5 md:grid-cols-[1.05fr_1fr] md:gap-8">
          <div><SignMediaPair videoUrl={question.videoUrl}><button type="button" onClick={()=>setZoom(true)} aria-label="放大手语图" className="relative block h-[30svh] min-h-[180px] w-full overflow-hidden rounded-2xl border border-bark/15 bg-white md:h-[45svh]">
            <Image src={`/api/signs/image/${question.signId}`} alt="本题手语动作图" fill unoptimized priority sizes="(min-width: 768px) 48vw, 92vw" className="object-contain p-4" /></button></SignMediaPair><p className="mt-2 text-center text-[11px] text-bark/55">看清动作，再选答案 · 点击图片可放大</p></div>
          <section><h1 className="brush-text text-[24px] sm:text-[30px]">这个手语，是什么意思？</h1><p className="mb-4 mt-1 text-[13px] text-bark/60">{round.style==='relay'?`轮到${round.names[round.index%2]}，先讨论，再由主持人选择。`:'一起想一想，再请主持人选择。'}</p>
            <div className="grid grid-cols-2 gap-3">{question.choices.map((choice,index)=><button key={index} type="button" disabled={answered} onClick={()=>setRound(previous=>previous?answerActivity(previous,index):previous)} data-testid={`activity-choice-${index}`}
              className={cn('min-h-20 break-words rounded-2xl border-2 p-4 text-left text-[19px] leading-snug transition-colors sm:min-h-24 sm:text-[24px]',answered&&index===question.answerIndex?'border-moss bg-moss/10':answered&&index===picked?'border-ochre/50 bg-ochre/10':'border-bark/15 bg-white/70 enabled:hover:border-moss/60')}>
              <span className="mb-1 block text-[11px] text-bark/50">{String.fromCharCode(65+index)}{answered&&index===question.answerIndex?' · 正确答案':''}</span>{choice}</button>)}</div>
            {!answered ? <Button variant="ghost" className="mt-4 w-full" onClick={()=>setRound(previous=>previous?answerActivity(previous,null):previous)}>先揭晓，一起学一遍</Button> : <div role="status" className="mt-4 rounded-2xl border border-moss/20 bg-moss/5 p-4" data-testid="activity-feedback">
              <p className="text-[17px] font-medium text-moss">{picked===null?'一起认识这个词':correct?'答对了，给你一片掌声！':'没关系，我们又认识了一个词'}</p><p className="mt-2 text-[18px]">答案：{question.correctMeaning}{round.style==='relay'&&correct?' · +1 分':''}</p>
              <details className="mt-3 text-[13px] leading-relaxed text-bark/70"><summary className="cursor-pointer">看看动作说明</summary><p className="mt-2 whitespace-pre-line">{question.explanation}</p><Link href={`/dictionary/${question.signId}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-moss underline">打开完整词条 ↗</Link></details>
              <Button size="lg" className="mt-4 w-full" onClick={()=>setRound(previous=>previous?nextActivityQuestion(previous):previous)} data-testid="activity-next">{round.index===round.questions.length-1?'看看本轮收获':'下一题 →'}</Button>
            </div>}
          </section>
        </div>
      </>}
    </div>
    {zoom&&<dialog ref={dialog} onCancel={()=>setZoom(false)} onClose={()=>setZoom(false)} className="m-auto w-[94vw] max-w-5xl rounded-2xl bg-white p-4 backdrop:bg-ink/70"><div className="flex justify-end"><Button variant="ink" onClick={()=>{dialog.current?.close();setZoom(false)}}>关闭大图</Button></div><div className="relative mt-3 h-[75svh]"><Image src={`/api/signs/image/${question.signId}`} alt="放大的本题手语动作图" fill unoptimized sizes="90vw" className="object-contain" /></div></dialog>}
  </div>, document.body)
}
