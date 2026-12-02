import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { LessonTreeItem } from '@/lib/curriculum/types'
import type { LessonProgressMap } from '@/lib/progress/service'
import type { ExamGate } from '@/lib/progress/finalExam'
import { cn } from '@/lib/utils'
import { FinalExamGate } from './FinalExamGate'
import { ForestSticker, type ForestStickerName } from './ForestSticker'
import chapters from '../../../prisma/seed-data/authorized-expansion.json'
import { sentenceChapters } from '@/lib/sentences/chapters'

const X_POSITIONS = [28, 72, 30, 68, 36, 64, 31, 70, 42]
const STEP_Y = 138
const TOP_PADDING = 72
const CURATED_TOPICS = new Map(chapters.map((chapter) => [`dict-ext-unit-${chapter.key}`, chapter.key]))
const THEMED_CHAPTERS = new Map(sentenceChapters.map((chapter) => [chapter.mainUnitId, chapter]))

const UNIT_SCENES = [
  {
    key: 'spring',
    icon: 'spring-bird',
    friend: 'spring-squirrel',
    accent: 'spring-fox',
    plant: 'spring-snail',
  },
  {
    key: 'summer',
    icon: 'summer-fireflies',
    friend: 'summer-frog',
    accent: 'summer-butterfly',
    plant: 'summer-deer',
  },
  {
    key: 'autumn',
    icon: 'autumn-bird',
    friend: 'autumn-fox',
    accent: 'autumn-squirrel',
    plant: 'autumn-mushrooms',
  },
  {
    key: 'winter',
    icon: 'winter-pinecone',
    friend: 'winter-deer',
    accent: 'winter-fox',
    plant: 'winter-bird',
  },
  {
    key: 'spring',
    icon: 'spring-owl',
    friend: 'spring-rabbit',
    accent: 'spring-bee',
    plant: 'spring-hedgehog',
  },
  {
    key: 'summer',
    icon: 'summer-turtle',
    friend: 'summer-otter',
    accent: 'summer-dragonfly',
    plant: 'summer-ladybug',
  },
  {
    key: 'autumn',
    icon: 'autumn-hedgehog',
    friend: 'autumn-badger',
    accent: 'autumn-owl-leaf',
    plant: 'autumn-chipmunk',
  },
  {
    key: 'winter',
    icon: 'winter-owl',
    friend: 'winter-rabbit',
    accent: 'winter-fox-snow',
    plant: 'winter-bird-berries',
  },
] as const

type UnitScene = (typeof UNIT_SCENES)[number] & {
  icon: ForestStickerName
  friend: ForestStickerName
  accent: ForestStickerName
  plant: ForestStickerName
}
type LessonState = 'cleared' | 'current' | 'locked'

type Props = {
  units: LessonTreeItem[]
  progress: LessonProgressMap
  examGates?: Record<string, ExamGate>
  mistakeCounts?: Record<string, number>
  completedUnitIds?: string[]
}

export function ForestPath({ units, progress, examGates, mistakeCounts = {}, completedUnitIds = [] }: Props) {
  const firstUnclearedLessonId = units
    .filter((unit) => !THEMED_CHAPTERS.has(unit.unit.id) && examGates?.[unit.unit.id]?.state !== 'locked-passed' && !completedUnitIds.includes(unit.unit.id))
    .flatMap((u) => u.lessons)
    .find((lesson) => !progress[lesson.id])?.id ?? null

  return (
    <>
    <details className="paper rounded-2xl border border-moss/20 px-4 py-3">
      <summary className="cursor-pointer text-[14px] font-medium text-ink">选择学习主题 · {units.length} 个单元</summary>
      <nav aria-label="单元导航" className="mt-3 flex flex-wrap gap-2">
        {units.map(({ unit }) => (
          <a key={unit.id} href={`#unit-${unit.id}`} className="rounded-full border border-moss/20 bg-cream px-3 py-1.5 text-[12px] text-moss hover:border-moss/60">
            {unit.title}
          </a>
        ))}
      </nav>
    </details>
    <div className="forest-path-stack">
      {units.map((u, ui) => (
        <UnitPath
          key={u.unit.id}
          unit={u.unit}
          lessons={u.lessons}
          progress={progress}
          unitIndex={ui}
          examGate={examGates?.[u.unit.id]}
          mistakeCount={mistakeCounts[u.unit.id] ?? 0}
          completedUnit={completedUnitIds.includes(u.unit.id)}
          scene={UNIT_SCENES[ui % UNIT_SCENES.length]}
          firstUnclearedLessonId={THEMED_CHAPTERS.has(u.unit.id)
            ? u.lessons.find((lesson) => !progress[lesson.id])?.id ?? null
            : firstUnclearedLessonId}
        />
      ))}
    </div>
    </>
  )
}

function UnitPath({
  unit, lessons, progress, unitIndex, examGate, mistakeCount, completedUnit, scene, firstUnclearedLessonId,
}: {
  unit: LessonTreeItem['unit']
  lessons: LessonTreeItem['lessons']
  progress: LessonProgressMap
  unitIndex: number
  examGate?: ExamGate
  mistakeCount: number
  completedUnit: boolean
  scene: UnitScene
  firstUnclearedLessonId: string | null
}) {
  const nodes = lessons.map((l, i) => ({
    lesson: l,
    x: X_POSITIONS[i % X_POSITIONS.length],
    y: TOP_PADDING + i * STEP_Y,
  }))
  const height = nodes.length === 0
    ? 0
    : TOP_PADDING + (nodes.length - 1) * STEP_Y + 104
  const pathD = buildPath(nodes)
  const cleared = lessons.filter((l) => progress[l.id]).length
  const chapter = THEMED_CHAPTERS.get(unit.id)

  return (
    <section id={`unit-${unit.id}`} className={cn('forest-unit-section scroll-mt-24', `season-${scene.key}`)}>
      <SeasonScenery scene={scene} />
      <UnitSign
        unit={unit}
        cleared={cleared}
        total={lessons.length}
        index={unitIndex}
        scene={scene}
      />
      {chapter && <p className="relative z-10 px-5 text-center text-[13px] text-bark/80">{unit.description} 每关先练词语，再看短句选句意。</p>}
      {completedUnit && lessons.some((lesson) => lesson.kind === 'communication' && !progress[lesson.id]) &&
        <p className="relative z-10 px-5 text-center text-[12px] text-moss">原有通关保留，新增交流练习可直接进入。</p>}

      {nodes.length > 0 && (
        <div className="forest-road relative" style={{ height }}>
          <svg
            viewBox={`0 0 100 ${height}`}
            preserveAspectRatio="none"
            className="forest-path-svg absolute inset-0 h-full w-full"
            aria-hidden
          >
            <path
              d={pathD}
              stroke="var(--season-road-bed)"
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
              vectorEffect="non-scaling-stroke"
              className="forest-path-bed"
            />
            <path
              d={pathD}
              stroke="var(--season-glow)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray="1 16"
              fill="none"
              vectorEffect="non-scaling-stroke"
              className="forest-path-glow"
            />
            <path
              d={pathD}
              stroke="var(--season-path)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="3 8"
              fill="none"
              vectorEffect="non-scaling-stroke"
              className="forest-path-line"
            />
          </svg>

          {nodes.map((n, i) => (
            <LessonNode
              key={n.lesson.id}
              x={n.x}
              y={n.y}
              order={i + 1}
              lesson={n.lesson}
              stars={progress[n.lesson.id]?.stars ?? 0}
              state={
                progress[n.lesson.id]
                  ? 'cleared'
                  : n.lesson.id === firstUnclearedLessonId || completedUnit || examGate?.state === 'locked-passed'
                    ? 'current'
                    : 'locked'
              }
              delayMs={i * 85}
            />
          ))}
        </div>
      )}

      <Link href={`/review?unitId=${encodeURIComponent(unit.id)}`} data-testid={`chapter-review-${unit.id}`}
        className="paper relative z-10 mx-4 mb-3 flex items-center justify-between gap-3 rounded-2xl border border-moss/25 px-4 py-3 text-ink">
        <div><p className="text-[14px] font-medium">错题复习</p><p className="mt-0.5 text-[12px] text-bark/65">{chapter
          ? mistakeCount ? `已记录 ${mistakeCount} 项错题` : '复习答错的词语和句子'
          : mistakeCount ? `已记录 ${mistakeCount} 个错词，随时再练一组` : '本章错词会自动收录，随时回来巩固'}</p></div>
        <span className="text-moss" aria-hidden>→</span>
      </Link>
      {CURATED_TOPICS.has(unit.id) && (
        <div className="relative z-10 px-5 pb-3 text-center">
          <Link href={`/dictionary?${new URLSearchParams({ topic: CURATED_TOPICS.get(unit.id)! })}`} className="text-[13px] text-moss underline underline-offset-4">
            先看看本章词语 →
          </Link>
        </div>
      )}

      <FinalExamGate unitId={unit.id} gate={examGate ?? { state: 'available' }} />
      {chapter && <div className="relative z-10 mx-4 mt-3 space-y-2">
        <h4 className="text-sm font-semibold text-ink">进阶选修</h4>
        {[chapter.advanced, ...chapter.advancedAlternatives ?? []].map((overview) => (
          <Link key={overview.file} href={`/learn/dialogues/${chapter.id}${overview.dialogueId ? '?dialogue='+overview.dialogueId : ''}`}
            className="paper flex items-center justify-between gap-3 rounded-2xl border border-moss/25 px-4 py-3 text-ink">
            <div>
              <p className="text-[14px] font-medium">{overview.title}</p>
              <p className="mt-0.5 text-[12px] text-bark/70">{overview.durationLabel} · 先看完整对话，再逐句学</p>
            </div>
            <span aria-hidden className="text-moss">→</span>
          </Link>
        ))}
      </div>}
    </section>
  )
}

function buildPath(nodes: { x: number; y: number }[]): string {
  if (nodes.length === 0) return ''
  let d = `M ${nodes[0].x} ${nodes[0].y}`
  for (let i = 1; i < nodes.length; i++) {
    const p = nodes[i - 1]
    const c = nodes[i]
    const midY = (p.y + c.y) / 2
    d += ` C ${p.x} ${midY + 28}, ${c.x} ${midY - 28}, ${c.x} ${c.y}`
  }
  return d
}

function UnitSign({
  unit, cleared, total, index, scene,
}: {
  unit: LessonTreeItem['unit']
  cleared: number
  total: number
  index: number
  scene: UnitScene
}) {
  return (
    <div className="forest-unit-header">
      <div className="forest-season-medallion" aria-hidden>
        <ForestSticker name={scene.icon} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex min-w-0 items-center gap-2">
          <span className="forest-chapter-code">CH.{String(index + 1).padStart(2, '0')}</span>
          <h3 className="brush-text truncate text-[24px] leading-none text-[color:var(--season-ink)]">
            {unit.title}
          </h3>
        </div>
      </div>
      <div className="forest-unit-progress" aria-label={`已完成 ${cleared} / ${total}`}>
        <ForestSticker name={scene.friend} className="h-7 w-7 animal-bob" />
        <span>{cleared}/{total}</span>
      </div>
    </div>
  )
}

function LessonNode({
  x, y, order, lesson, stars, state, delayMs,
}: {
  x: number
  y: number
  order: number
  lesson: LessonTreeItem['lessons'][number]
  stars: number
  state: LessonState
  delayMs: number
}) {
  const nodeContent = (
    <span className={cn(
      'forest-node-entry block relative',
      state === 'current' && 'forest-node-current',
      state === 'locked' && 'forest-node-locked',
    )}>
      {state === 'current' && (
        <>
          <span className="forest-current-ring" aria-hidden />
          <span className="forest-current-ring" aria-hidden />
        </>
      )}
      <div
        className={cn(
          'forest-node-core relative flex h-[72px] w-[72px] items-center justify-center rounded-full',
          state === 'cleared' && 'forest-node-cleared-core',
          state === 'current' && 'forest-node-current-core',
          state === 'locked' && 'forest-node-locked-core',
        )}
      >
        <span className="forest-node-shine" aria-hidden />
        {state === 'cleared' ? (
          <CheckMark />
        ) : state === 'locked' ? (
          <LockIcon />
        ) : (
          <span className="forest-node-number-current text-[21px] font-bold tabular-nums">
            {order}
          </span>
        )}
      </div>

      <div className="forest-node-label">
        <div className={cn(
          'truncate text-[14px] font-semibold leading-tight transition-colors group-hover:text-[color:var(--season-ink)]',
          state === 'locked' ? 'text-bark/58' : 'text-ink',
        )}>
          {lesson.title}
        </div>
        {state === 'cleared' ? (
          <div className="mt-1 flex justify-center gap-0.5">
            {[1, 2, 3].map((s) => (
              <svg
                key={s}
                viewBox="0 0 24 24"
                className={cn(
                  'h-3 w-3 transition-transform group-hover:scale-110',
                  s <= stars ? 'text-[color:var(--season-accent)]' : 'text-bark/15',
                )}
                fill="currentColor"
                aria-hidden
              >
                <path d="M12 2 L14.8 9 L22 9.6 L16.4 14.4 L18.2 21.4 L12 17.6 L5.8 21.4 L7.6 14.4 L2 9.6 L9.2 9 Z" />
              </svg>
            ))}
          </div>
        ) : state === 'locked' ? (
          null
        ) : (
          <div className="mt-1 text-[12px] tabular-nums text-[color:var(--season-muted)]">
            {lesson.kind === 'communication' ? '实际交流 · ' : lesson.kind === 'themed' ? '词语＋短句 · ' : ''}{lesson.questionCount} 题
          </div>
        )}
      </div>
    </span>
  )

  const baseStyle = {
    left: `${x}%`,
    top: y,
    transform: 'translate(-50%, -50%)',
    '--node-delay': `${delayMs}ms`,
  } as CSSProperties

  if (state === 'locked') {
    return (
      <span
        data-testid="lesson-locked"
        aria-label={`第 ${order} 关未解锁：${lesson.title}`}
        aria-disabled="true"
        className="absolute group cursor-not-allowed select-none"
        style={baseStyle}
      >
        {nodeContent}
      </span>
    )
  }

  return (
    <Link
      href={`/learn/${lesson.id}`}
      data-testid="lesson-link"
      aria-label={`第 ${order} 关：${lesson.title}`}
      className="absolute group"
      style={baseStyle}
    >
      {nodeContent}
    </Link>
  )
}

function SeasonScenery({ scene }: { scene: UnitScene }) {
  return (
    <div className="season-scenery" aria-hidden>
      <span className="season-orb season-orb-a" />
      <span className="season-orb season-orb-b" />
      <span className="season-dot season-dot-a" />
      <span className="season-dot season-dot-b" />
      <ForestSticker name={scene.friend} className="season-sticker season-sticker-friend" />
      <ForestSticker name={scene.accent} className="season-sticker season-sticker-accent" />
      <ForestSticker name={scene.plant} className="season-sticker season-sticker-plant" />
      <ForestSticker name={scene.icon} className="season-sticker season-sticker-icon" />
    </div>
  )
}

function CheckMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12 L 10 17 L 19 7" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-bark/40" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 11 V8 A5 5 0 0 1 17 8 V11" />
      <rect x="5.5" y="11" width="13" height="9" rx="2.2" />
      <path d="M12 15 V17" />
    </svg>
  )
}
