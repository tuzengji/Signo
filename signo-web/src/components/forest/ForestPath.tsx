import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { LessonTreeItem } from '@/lib/curriculum/types'
import type { LessonProgressMap } from '@/lib/progress/service'
import type { ExamGate } from '@/lib/progress/finalExam'
import { cn } from '@/lib/utils'
import { Riso } from '@/components/ui/Riso'
import { FinalExamGate } from './FinalExamGate'
import { UnitJump } from './UnitJump'
import chapters from '../../../prisma/seed-data/authorized-expansion.json'
import { sentenceChapters } from '@/lib/sentences/chapters'

/* 森林之路：每个单元是一段可以折叠的小路。关卡沿一条手画的虚线左右错开排列，
 * 走过的路段变成实线；正在学的那一关外面有一圈蜡笔线。 */

const X_POSITIONS = [20, 76, 28, 72, 22, 78, 32, 70]
const STEP_Y = 108
const TOP = 46
const CURATED_TOPICS = new Map(chapters.map((chapter) => [`dict-ext-unit-${chapter.key}`, chapter.key]))
const THEMED_CHAPTERS = new Map(sentenceChapters.map((chapter) => [chapter.mainUnitId, chapter]))
const PLATES = ['var(--color-leaf)', 'var(--color-butter)', 'var(--color-sky)', 'var(--color-peach)', 'var(--color-lilac)', 'var(--color-heart)']

type LessonState = 'cleared' | 'current' | 'locked'

type Props = {
  units: LessonTreeItem[]
  progress: LessonProgressMap
  examGates?: Record<string, ExamGate>
  mistakeCounts?: Record<string, number>
  completedUnitIds?: string[]
  /** 单元目录的名字 */
  navLabel?: string
}

export function ForestPath({ units, progress, examGates, mistakeCounts = {}, completedUnitIds = [], navLabel = '选择学习主题' }: Props) {
  const firstUnclearedLessonId = units
    .filter((unit) => !THEMED_CHAPTERS.has(unit.unit.id) && examGates?.[unit.unit.id]?.state !== 'locked-passed' && !completedUnitIds.includes(unit.unit.id))
    .flatMap((u) => u.lessons)
    .find((lesson) => !progress[lesson.id])?.id ?? null

  // 默认展开正在学的那个单元：先找学到一半的，再找还没学完的。
  const cleared = (u: LessonTreeItem) => u.lessons.filter((lesson) => progress[lesson.id]).length
  const open = units.find((u) => cleared(u) > 0 && cleared(u) < u.lessons.length)
    ?? units.find((u) => u.lessons.some((lesson) => lesson.id === firstUnclearedLessonId))
    ?? units.find((u) => cleared(u) < u.lessons.length)
    ?? units[0]

  return (
    <div className="path">
      <UnitJump />
      <nav aria-label="单元导航" className="unit-index">
        <p className="unit-index-title">{navLabel} · <span className="num">{units.length}</span> 个单元</p>
        <div className="unit-index-chips">
          {units.map(({ unit }) => (
            <a key={unit.id} href={`#unit-${unit.id}`} className="chip">{unit.title}</a>
          ))}
        </div>
      </nav>
      <div className="units">
        {units.map((u, ui) => (
          <UnitPath
            key={u.unit.id}
            unit={u.unit}
            lessons={u.lessons}
            progress={progress}
            unitIndex={ui}
            open={u.unit.id === open?.unit.id}
            examGate={examGates?.[u.unit.id]}
            mistakeCount={mistakeCounts[u.unit.id] ?? 0}
            completedUnit={completedUnitIds.includes(u.unit.id)}
            firstUnclearedLessonId={THEMED_CHAPTERS.has(u.unit.id)
              ? u.lessons.find((lesson) => !progress[lesson.id])?.id ?? null
              : firstUnclearedLessonId}
          />
        ))}
      </div>
    </div>
  )
}

function UnitPath({
  unit, lessons, progress, unitIndex, open, examGate, mistakeCount, completedUnit, firstUnclearedLessonId,
}: {
  unit: LessonTreeItem['unit']
  lessons: LessonTreeItem['lessons']
  progress: LessonProgressMap
  unitIndex: number
  open: boolean
  examGate?: ExamGate
  mistakeCount: number
  completedUnit: boolean
  firstUnclearedLessonId: string | null
}) {
  const nodes = lessons.map((lesson, i) => {
    const state: LessonState = progress[lesson.id]
      ? 'cleared'
      : lesson.id === firstUnclearedLessonId || completedUnit || examGate?.state === 'locked-passed'
        ? 'current'
        : 'locked'
    return { lesson, state, x: X_POSITIONS[i % X_POSITIONS.length], y: TOP + i * STEP_Y }
  })
  const height = nodes.length === 0 ? 0 : TOP + (nodes.length - 1) * STEP_Y + 58
  const cleared = lessons.filter((l) => progress[l.id]).length
  const chapter = THEMED_CHAPTERS.get(unit.id)
  const done = lessons.length > 0 && cleared === lessons.length
  const plate = PLATES[unitIndex % PLATES.length]

  return (
    <details id={`unit-${unit.id}`} className="unit" open={open} style={{ '--plate': plate } as CSSProperties}>
      <summary className="unit-head">
        <span className="unit-no num" aria-hidden>{String(unitIndex + 1).padStart(2, '0')}</span>
        <h3 className="unit-title">{unit.title}</h3>
        <span className={cn('unit-count', done && 'is-done')} aria-label={`已完成 ${cleared} / ${lessons.length}`}>
          {done && <Riso name="check" size={16} plain />}
          <span className="num">{cleared}/{lessons.length}</span>
        </span>
        <Riso name="chevronDown" size={20} plain className="unit-caret" />
      </summary>

      <div className="unit-body">
        {chapter && <p className="unit-note">{unit.description} 每关先练词语，再看短句选句意。</p>}
        {completedUnit && lessons.some((lesson) => lesson.kind === 'communication' && !progress[lesson.id]) &&
          <p className="unit-note unit-note--good">原有通关保留，新增交流练习可直接进入。</p>}

        {nodes.length > 0 && (
          <div className="route" style={{ height }}>
            <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="route-line" aria-hidden>
              <path d={buildPath(nodes, () => true)} className="route-ahead" vectorEffect="non-scaling-stroke" />
              <path d={buildPath(nodes, (i) => nodes[i].state !== 'locked')} className="route-done" vectorEffect="non-scaling-stroke" />
            </svg>
            {nodes.map((n, i) => (
              <LessonNode
                key={n.lesson.id}
                x={n.x}
                y={n.y}
                order={i + 1}
                lesson={n.lesson}
                stars={progress[n.lesson.id]?.stars ?? 0}
                state={n.state}
                next={n.lesson.id === firstUnclearedLessonId}
                delayMs={i * 70}
              />
            ))}
          </div>
        )}

        <div className="unit-extras">
          <Link href={`/review?unitId=${encodeURIComponent(unit.id)}`} data-testid={`chapter-review-${unit.id}`} className="card card--tight row-link">
            <div>
              <p className="row-title">错题复习</p>
              <p className="row-note">{chapter
                ? mistakeCount ? `已记录 ${mistakeCount} 项错题` : '复习答错的词语和句子'
                : mistakeCount ? `已记录 ${mistakeCount} 个错词，随时再练一组` : '本章错词会自动收录，随时回来巩固'}</p>
            </div>
            <Riso name="arrowRight" size={20} plain className="go" />
          </Link>
          {CURATED_TOPICS.has(unit.id) && (
            <Link href={`/dictionary?${new URLSearchParams({ topic: CURATED_TOPICS.get(unit.id)! })}`} className="text-link">
              <Riso name="book" size={20} /> 先看看本章词语
            </Link>
          )}

          <FinalExamGate unitId={unit.id} gate={examGate ?? { state: 'available' }} />

          {chapter && <div className="electives">
            <h4 className="electives-title">进阶选修</h4>
            {[chapter.advanced, ...chapter.advancedAlternatives ?? []].map((overview) => (
              <Link key={overview.file} href={`/learn/dialogues/${chapter.id}${overview.dialogueId ? '?dialogue=' + overview.dialogueId : ''}`}
                className="card card--tight row-link">
                <Riso name="chat" size={30} />
                <div className="grow">
                  <p className="row-title">{overview.title}</p>
                  <p className="row-note">{overview.durationLabel} · 先看完整对话，再逐句学</p>
                </div>
                <Riso name="arrowRight" size={20} plain className="go" />
              </Link>
            ))}
          </div>}
        </div>
      </div>
    </details>
  )
}

/** 把相邻两关连成一条蜿蜒的线；`keep(i)` 决定第 i-1 关到第 i 关这一段画不画。 */
function buildPath(nodes: { x: number; y: number }[], keep: (index: number) => boolean): string {
  let d = ''
  for (let i = 1; i < nodes.length; i++) {
    if (!keep(i)) continue
    const p = nodes[i - 1]
    const c = nodes[i]
    const midY = (p.y + c.y) / 2
    d += `M${p.x} ${p.y}C${p.x} ${midY + 22} ${c.x} ${midY - 22} ${c.x} ${c.y}`
  }
  return d
}

function LessonNode({
  x, y, order, lesson, stars, state, next, delayMs,
}: {
  x: number
  y: number
  order: number
  lesson: LessonTreeItem['lessons'][number]
  stars: number
  state: LessonState
  next: boolean
  delayMs: number
}) {
  const content = (
    <>
      <span className="node-core">
        {state === 'current' && (
          <svg className="node-ring boil" viewBox="0 0 100 100" aria-hidden>
            <path d="M50 6C76 4 95 24 94 50C93 77 74 95 49 94C23 93 5 75 6 49C7 24 25 8 50 6" />
            <path d="M51 5C75 6 96 26 93 52C91 76 73 96 48 93C24 91 4 73 7 48C9 25 27 5 51 5" />
            <path d="M49 7C77 5 94 27 95 49C95 78 72 94 50 95C22 94 6 72 5 50C6 23 26 9 49 7" />
          </svg>
        )}
        <span className="node-face">
          {state === 'cleared' ? <Riso name="check" size={28} plain />
            : state === 'locked' ? <Riso name="lock" size={24} />
            : <span className="num">{order}</span>}
        </span>
      </span>
      <span className="node-label">
        {next && <span className="tag tag--butter node-next">从这里继续</span>}
        <span className="node-title">{lesson.title}</span>
        {state === 'cleared' ? (
          <span className="node-stars" aria-label={`${stars} 星`}>
            {[1, 2, 3].map((s) => <Riso key={s} name="star" size={15} plain={s > stars} className={cn(s > stars && 'is-off')} />)}
          </span>
        ) : state === 'current' ? (
          <span className="node-meta">
            {lesson.kind === 'communication' ? '实际交流 · ' : lesson.kind === 'themed' ? '词语＋短句 · ' : ''}<span className="num">{lesson.questionCount}</span> 题
          </span>
        ) : null}
      </span>
    </>
  )
  const style = { left: `${x}%`, top: y, '--d': `${delayMs}ms` } as CSSProperties
  const className = cn('node', `node--${state}`, x > 50 && 'node--right', next && 'node--next')

  if (state === 'locked') {
    return (
      <span data-testid="lesson-locked" aria-label={`第 ${order} 关未解锁：${lesson.title}`} aria-disabled="true" className={className} style={style}>
        {content}
      </span>
    )
  }
  return (
    <Link href={`/learn/${lesson.id}`} data-testid="lesson-link" aria-label={`第 ${order} 关：${lesson.title}`} className={className} style={style}>
      {content}
    </Link>
  )
}
