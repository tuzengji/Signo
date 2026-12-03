import type { LessonTreeItem } from '@/lib/curriculum/types'
import type { LessonProgressMap } from '@/lib/progress/service'
import type { ExamGate } from '@/lib/progress/finalExam'
import { UnitJump } from './UnitJump'
import { UnitSection, type LessonState, type Scenery, type UnitData } from './UnitSection'
import type { MascotName } from './Mascot'
import chapters from '../../../prisma/seed-data/authorized-expansion.json'
import { sentenceChapters } from '@/lib/sentences/chapters'

/* 森林之路：每个单元是一条彩色横幅，点开是一段小路。关卡是一颗颗圆按键，沿一串圆点左右错开排列：
 * 没开的是灰的，正在学的是这个单元的颜色（外面有一圈光环，上下轻轻跳），学完的变成金色。
 *
 * 这里（服务端）只把每个单元要画的东西算成一份数据；画的部分在 UnitSection（浏览器端）。
 * 四十多个单元里只有展开的那一个会画出里面的关卡，其余的点开时才画，首页因此小了一个数量级。 */

const X_POSITIONS = [20, 76, 28, 72, 22, 78, 32, 70]
const STEP_Y = 116
const TOP = 50
const CURATED_TOPICS = new Map(chapters.map((chapter) => [`dict-ext-unit-${chapter.key}`, chapter.key]))
const THEMED_CHAPTERS = new Map(sentenceChapters.map((chapter) => [chapter.mainUnitId, chapter]))
/* 路两边的花草树木（scripts/build-mascots.py 画的像素画）。大的放在两关之间的空地上，小的点在另一侧。 */
const BIG_SCENERY = ['tree', 'pine', 'bush', 'mushroom', 'tree', 'bush', 'pine'] as const
const SMALL_SCENERY = ['flower', 'grass', 'stone', 'grass', 'flower'] as const
const PLATES = ['var(--color-leaf)', 'var(--color-butter)', 'var(--color-sky)', 'var(--color-peach)', 'var(--color-lilac)', 'var(--color-heart)']

type Props = {
  units: LessonTreeItem[]
  progress: LessonProgressMap
  examGates?: Record<string, ExamGate>
  mistakeCounts?: Record<string, number>
  completedUnitIds?: string[]
  /** 还锁着的单元（前面的没通关） */
  lockedUnitIds?: string[]
  /** 站在「正在学的那一关」旁边的小动物（这位同学现在的等级） */
  buddy?: MascotName
}

export function ForestPath({ units, progress, examGates, mistakeCounts = {}, completedUnitIds = [], lockedUnitIds = [], buddy = 'squirrel' }: Props) {
  const isLocked = (u: LessonTreeItem) => lockedUnitIds.includes(u.unit.id)
  const firstUnclearedLessonId = units
    .filter((unit) => !THEMED_CHAPTERS.has(unit.unit.id) && examGates?.[unit.unit.id]?.state !== 'locked-passed' && !completedUnitIds.includes(unit.unit.id))
    .flatMap((u) => u.lessons)
    .find((lesson) => !progress[lesson.id])?.id ?? null

  // 默认展开正在学的那个单元：先找学到一半的，再找还没学完的。
  const cleared = (u: LessonTreeItem) => u.lessons.filter((lesson) => progress[lesson.id]).length
  const reachable = units.filter((u) => !isLocked(u))
  const open = reachable.find((u) => cleared(u) > 0 && cleared(u) < u.lessons.length)
    ?? reachable.find((u) => u.lessons.some((lesson) => lesson.id === firstUnclearedLessonId))
    ?? reachable.find((u) => cleared(u) < u.lessons.length)
    ?? units[0]

  return (
    <div className="path">
      <UnitJump />
      <div className="units">
        {units.map((u, ui) => (
          <UnitSection
            key={u.unit.id}
            unit={unitData({
              item: u,
              progress,
              index: ui,
              buddy,
              locked: isLocked(u),
              open: u.unit.id === open?.unit.id,
              examGate: examGates?.[u.unit.id],
              mistakeCount: mistakeCounts[u.unit.id] ?? 0,
              completedUnit: completedUnitIds.includes(u.unit.id),
              firstUnclearedLessonId: THEMED_CHAPTERS.has(u.unit.id)
                ? u.lessons.find((lesson) => !progress[lesson.id])?.id ?? null
                : firstUnclearedLessonId,
            })}
          />
        ))}
      </div>
    </div>
  )
}

function unitData({ item, progress, index, open, examGate, mistakeCount, completedUnit, firstUnclearedLessonId, buddy, locked }: {
  item: LessonTreeItem
  progress: LessonProgressMap
  index: number
  open: boolean
  examGate?: ExamGate
  mistakeCount: number
  completedUnit: boolean
  firstUnclearedLessonId: string | null
  buddy: MascotName
  locked: boolean
}): UnitData {
  const { unit, lessons } = item
  // 锁着的单元只画一条横幅，里面的东西一概不用算
  if (locked) {
    return {
      id: unit.id, title: unit.title, index, plate: PLATES[index % PLATES.length], locked: true,
      cleared: 0, total: lessons.length, open: false, height: 0, pathAhead: '', pathDone: '',
      nodes: [], scenery: [], mistakeCount: 0, topic: null, gate: { state: 'available' }, electives: [],
    }
  }
  const nodes = lessons.map((lesson, i) => {
    const state: LessonState = progress[lesson.id]
      ? 'cleared'
      : lesson.id === firstUnclearedLessonId || completedUnit || examGate?.state === 'locked-passed'
        ? 'current'
        : 'locked'
    return {
      id: lesson.id, title: lesson.title, questionCount: lesson.questionCount, state,
      stars: progress[lesson.id]?.stars ?? 0, next: lesson.id === firstUnclearedLessonId,
      x: X_POSITIONS[i % X_POSITIONS.length], y: TOP + i * STEP_Y,
    }
  })
  const chapter = THEMED_CHAPTERS.get(unit.id)
  // 两关之间那段路的两侧是空的：一侧放一棵大的（或者小动物），另一侧点一株小的
  const nextIndex = nodes.findIndex((node) => node.next)
  const buddySlot = nextIndex < 0 ? -1 : Math.min(nextIndex, nodes.length - 2)
  const scenery: Scenery[] = []
  for (let i = 0; i + 1 < nodes.length; i++) {
    const y = (nodes[i].y + nodes[i + 1].y) / 2
    const bigOnLeft = nodes[i].x > 50
    scenery.push(i === buddySlot
      ? { kind: 'buddy', name: buddy, x: bigOnLeft ? 10 : 90, y: y - 4, size: 52 }
      : { kind: 'plant', name: BIG_SCENERY[(index * 3 + i) % BIG_SCENERY.length], x: bigOnLeft ? 9 : 91, y, size: 44 })
    if ((index + i) % 2 === 0) scenery.push({ kind: 'plant', name: SMALL_SCENERY[(index + i * 2) % SMALL_SCENERY.length], x: bigOnLeft ? 88 : 12, y: y + 14, size: 28 })
  }
  return {
    id: unit.id,
    title: unit.title,
    index,
    plate: PLATES[index % PLATES.length],
    locked: false,
    cleared: lessons.filter((lesson) => progress[lesson.id]).length,
    total: lessons.length,
    open,
    height: nodes.length === 0 ? 0 : TOP + (nodes.length - 1) * STEP_Y + 62,
    pathAhead: buildPath(nodes, () => true),
    pathDone: buildPath(nodes, (i) => nodes[i].state !== 'locked'),
    nodes,
    scenery,
    mistakeCount,
    topic: CURATED_TOPICS.get(unit.id) ?? null,
    gate: examGate ?? { state: 'available' },
    electives: chapter ? [chapter.advanced, ...chapter.advancedAlternatives ?? []].map((overview) => ({
      key: overview.file,
      href: `/learn/dialogues/${chapter.id}${overview.dialogueId ? '?dialogue=' + overview.dialogueId : ''}`,
      title: overview.title,
      duration: overview.durationLabel,
    })) : [],
  }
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
