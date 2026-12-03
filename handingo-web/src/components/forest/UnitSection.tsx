'use client'

import Link from 'next/link'
import { useRef, useState, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import { appFetch } from '@/lib/basePath'
import { Button, buttonClass } from '@/components/ui/button'
import { feel } from '@/lib/feel'
import type { ExamGate } from '@/lib/progress/finalExam'
import { cn } from '@/lib/utils'
import { Riso } from '@/components/ui/Riso'
import Image from '@/components/ui/AppImage'
import { Mascot, type MascotName } from './Mascot'
import { FinalExamGate } from './FinalExamGate'

export type LessonState = 'cleared' | 'current' | 'locked'

export type UnitNode = {
  id: string
  title: string
  questionCount: number
  state: LessonState
  stars: number
  /** 「开始」标在这一关上 */
  next: boolean
  x: number
  y: number
}

/** 路边的东西：一株花草树木，或者站在当前关卡旁边的小动物。x 是百分比，y 是像素。 */
export type Scenery =
  | { kind: 'plant'; name: string; x: number; y: number; size: number }
  | { kind: 'buddy'; name: MascotName; x: number; y: number; size: number }

export type UnitData = {
  id: string
  title: string
  index: number
  plate: string
  /** 这个单元还锁着 */
  locked: boolean
  /** 锁着的单元：这条线上现在还有几个开放名额 */
  credits: number
  cleared: number
  total: number
  open: boolean
  height: number
  pathAhead: string
  pathDone: string
  nodes: UnitNode[]
  scenery: Scenery[]
  mistakeCount: number
  /** 词库里对应的主题；有的话给一个「先看看本章词语」的入口 */
  topic: string | null
  gate: ExamGate
  electives: { key: string; href: string; title: string; duration: string }[]
}

/** 一个单元：横幅加里面的一段路。里面的关卡到展开时才画（默认展开的那个一开始就画）。 */
export function UnitSection({ unit }: { unit: UnitData }) {
  const [shown, setShown] = useState(unit.open)
  const done = unit.total > 0 && unit.cleared === unit.total
  if (unit.locked) return <LockedUnit unit={unit} />

  return (
    <details id={`unit-${unit.id}`} className="unit" open={unit.open} style={{ '--plate': unit.plate } as CSSProperties}
      onToggle={(event) => { if (event.currentTarget.open) setShown(true) }}>
      <summary className="unit-head">
        <span className="unit-no num" aria-hidden>{unit.index + 1}</span>
        <h3 className="unit-title">{unit.title}</h3>
        <span className={cn('unit-count', done && 'is-done')} aria-label={`已完成 ${unit.cleared} / ${unit.total}`}>
          {done && <Riso name="check" size={16} plain />}
          <span className="num">{unit.cleared}/{unit.total}</span>
        </span>
        <Riso name="chevronDown" size={20} plain className="unit-caret" />
      </summary>

      {shown && (
        <div className="unit-body">
          {unit.nodes.length > 0 && (
            <div className="route" style={{ height: unit.height }}>
              <svg viewBox={`0 0 100 ${unit.height}`} preserveAspectRatio="none" className="route-line" aria-hidden>
                <path d={unit.pathAhead} className="route-ahead" vectorEffect="non-scaling-stroke" />
                <path d={unit.pathDone} className="route-done" vectorEffect="non-scaling-stroke" />
              </svg>
              {unit.scenery.map((item, i) => (
                <span key={i} aria-hidden className={cn('scene', item.kind === 'buddy' && 'scene--buddy')}
                  style={{ left: `${item.x}%`, top: item.y, width: item.size, height: item.size, '--d': `${i * 60}ms` } as CSSProperties}>
                  {item.kind === 'buddy'
                    ? <Mascot name={item.name} bare className="h-full w-full" />
                    : <Image src={`/art/scenery/${item.name}.svg`} alt="" width={item.size} height={item.size} unoptimized />}
                </span>
              ))}
              {unit.nodes.map((node, i) => <LessonNode key={node.id} node={node} order={i + 1} />)}
            </div>
          )}

          <div className="unit-extras">
            {unit.mistakeCount > 0 && (
              <Link href={`/review?mode=book&unitId=${encodeURIComponent(unit.id)}`} data-testid={`chapter-review-${unit.id}`} className="card card--tight row-link">
                <Riso name="bookmark" size={30} />
                <div className="grow">
                  <p className="row-title">练错题本</p>
                  <p className="row-note"><span className="num">{unit.mistakeCount}</span> 题</p>
                </div>
                <Riso name="arrowRight" size={20} plain className="go" />
              </Link>
            )}
            {unit.topic && (
              <Link href={`/dictionary?${new URLSearchParams({ topic: unit.topic })}`} className="text-link">
                <Riso name="book" size={20} /> 先看看本章词语
              </Link>
            )}

            <FinalExamGate unitId={unit.id} gate={unit.gate} />

            {unit.electives.length > 0 && <div className="electives">
              <h4 className="electives-title">进阶选修</h4>
              {unit.electives.map((item) => (
                <Link key={item.key} href={item.href} className="card card--tight row-link">
                  <Riso name="chat" size={30} />
                  <div className="grow">
                    <p className="row-title">{item.title}</p>
                    <p className="row-note">{item.duration}</p>
                  </div>
                  <Riso name="arrowRight" size={20} plain className="go" />
                </Link>
              ))}
            </div>}
          </div>
        </div>
      )}
    </details>
  )
}

/* 锁着的单元：一条灰色的横幅。点开是一张小卡片：手里有名额就可以开放它，也可以直接去考综合复习（通过就算通关）。 */
function LockedUnit({ unit }: { unit: UnitData }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const canOpen = unit.credits > 0

  async function open() {
    if (busy) return
    setBusy(true); setFailed(false)
    try {
      const res = await appFetch('/api/learn/unlock-unit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ unitId: unit.id }) })
      if (res.status === 401) { router.push('/login'); return }
      if (!res.ok) throw new Error(String(res.status))
      feel.finish()
      dialog.current?.close()
      router.refresh()
      // 页面换成开着的样子之后，把这个单元展开并滚过去
      const started = Date.now()
      const timer = window.setInterval(() => {
        const element = document.getElementById(`unit-${unit.id}`)
        if (element instanceof HTMLDetailsElement) {
          element.open = true
          element.scrollIntoView({ behavior: 'smooth', block: 'start' })
          window.clearInterval(timer)
        } else if (Date.now() - started > 5000) window.clearInterval(timer)
      }, 150)
    } catch { setFailed(true) } finally { setBusy(false) }
  }

  return (
    <div id={`unit-${unit.id}`} className={cn('unit unit--locked', canOpen && 'can-open')}>
      <button type="button" className="unit-head" aria-haspopup="dialog" data-testid="unit-locked"
        aria-label={`第 ${unit.index + 1} 单元「${unit.title}」还没开放`} onClick={() => { setFailed(false); dialog.current?.showModal() }}>
        <span className="unit-no num" aria-hidden>{unit.index + 1}</span>
        <span className="unit-title">{unit.title}</span>
        {canOpen ? <span className="unit-open-chip">可开放</span> : <Riso name="lock" size={22} plain className="unit-lock" />}
      </button>
      <dialog ref={dialog} className="sheet leave" data-testid="unit-sheet">
        <h2 className="leave-title">{unit.title}</h2>
        <p className="leave-note">
          {canOpen ? <>你有 <span className="num">{unit.credits}</span> 个开放名额。</> : '每通关一个单元，就能再开放一个。'}
        </p>
        {failed && <p role="alert" className="notice notice--bad">没开成，再试一次。</p>}
        {canOpen && <Button size="lg" className="btn--block" onClick={open} disabled={busy} data-testid="unit-open">{busy ? '正在开放…' : '开放这个单元'}</Button>}
        <Link href={`/exam/${unit.id}`} className={buttonClass('ink', 'md', 'btn--block')} data-testid="unit-exam">直接考综合复习</Link>
        <Button variant="ghost" className="btn--block" onClick={() => dialog.current?.close()} data-testid="unit-sheet-close">先不了</Button>
      </dialog>
    </div>
  )
}

function LessonNode({ node, order }: { node: UnitNode; order: number }) {
  const { state, stars } = node
  const content = (
    <>
      <span className="node-core">
        <span className="node-ring" aria-hidden />
        <span className="node-face">
          {state === 'cleared' ? <Riso name="check" size={32} plain />
            : state === 'locked' ? <Riso name="lock" size={28} plain />
            : <span className="num">{order}</span>}
        </span>
      </span>
      <span className="node-label">
        {node.next && <span className="node-next">开始</span>}
        <span className="node-title">{node.title}</span>
        {state === 'cleared' ? (
          <span className="node-stars" aria-label={`${stars} 星`}>
            {[1, 2, 3].map((s) => <Riso key={s} name="star" size={18} plain={s > stars} className={cn(s > stars && 'is-off')} />)}
          </span>
        ) : state === 'current' ? (
          <span className="node-meta">
            <span className="num">{node.questionCount}</span> 题
          </span>
        ) : null}
      </span>
    </>
  )
  const style = { left: `${node.x}%`, top: node.y, '--d': `${(order - 1) * 70}ms` } as CSSProperties
  const className = cn('node', `node--${state}`, node.x > 50 && 'node--right', node.next && 'node--next')

  if (state === 'locked') {
    return (
      <span data-testid="lesson-locked" aria-label={`第 ${order} 关未解锁：${node.title}`} aria-disabled="true" className={className} style={style}>
        {content}
      </span>
    )
  }
  return (
    <Link href={`/learn/${node.id}`} data-testid="lesson-link" aria-label={`第 ${order} 关：${node.title}`} className={className} style={style}>
      {content}
    </Link>
  )
}
