import Link from 'next/link'
import type { CSSProperties } from 'react'
import { buttonClass } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { getCompletedUnitIds, getLessonTree, getLockedUnitIds } from '@/lib/curriculum/service'
import { getSessionUser } from '@/lib/auth/session'
import { getLessonProgressMap, getUserProgress } from '@/lib/progress/service'
import {
  decideExamGate,
  listUnitPasses,
  type ExamGate,
} from '@/lib/progress/finalExam'
import { ECONOMY } from '@/config/economy'
import { ForestPath } from '@/components/forest/ForestPath'
import { Mascot, TIER_MASCOT } from '@/components/forest/Mascot'
import { DailyQuestBanner } from '@/components/home/DailyQuestBanner'
import { StreakCard } from '@/components/home/StreakCard'
import { LevelCard } from '@/components/home/LevelCard'
import { getHud, getWeekActivity } from '@/lib/progress/hud'
import { getMistakeCountsByUnit } from '@/lib/mistakeBook/service'
import { sentenceChapters } from '@/lib/sentences/chapters'

export default async function Home() {
  const [tree, user] = await Promise.all([getLessonTree(), getSessionUser()])
  const lockedUnitIds = await getLockedUnitIds(user?.id ?? null)
  const [progress, userProgress, mistakeCounts, completedUnitIds, passes, hud, week] = user
    ? await Promise.all([
      getLessonProgressMap(user.id), getUserProgress(user.id), getMistakeCountsByUnit(user.id),
      getCompletedUnitIds(user.id), listUnitPasses(user.id), getHud(user.id), getWeekActivity(user.id),
    ])
    : [{}, null, {}, [], [], null, []]
  const buddy = TIER_MASCOT[user?.tier ?? 0] ?? 'squirrel'
  const themedIds = new Set(sentenceChapters.map((chapter) => chapter.mainUnitId))
  const themed = tree.filter((entry) => themedIds.has(entry.unit.id))
  const vocabulary = tree.filter((entry) => !themedIds.has(entry.unit.id))

  let examGates: Record<string, ExamGate> | undefined
  if (user) {
    const byUnit = new Map(passes.map((p) => [p.unitId, p.date]))
    examGates = Object.fromEntries(
      tree.map((t) => [
        t.unit.id,
        decideExamGate({
          unitPassDate: byUnit.get(t.unit.id) ?? null,
        }),
      ]),
    )
  }

  return (
    <div className="home rise">
      <div className="home-top stack">
        {user && userProgress && (
          <DailyQuestBanner
            todayXp={userProgress.todayXp}
            threshold={ECONOMY.DAILY_QUEST_THRESHOLD}
            alreadyClaimed={userProgress.dailyQuestClaimed}
            bonusXp={ECONOMY.DAILY_QUEST_BONUS_XP}
            bonusLeaves={ECONOMY.DAILY_QUEST_BONUS_LEAVES}
          />
        )}
        {!user && <GuestInvite />}
      </div>

      <section className="home-main">
        <div className="page-head">
          <h1 className="page-title">森林之路</h1>
        </div>

        {tree.length === 0 ? (
          <p className="empty">还没有课程。</p>
        ) : (
          <ForestPath units={themed.length ? themed : tree} progress={progress} examGates={examGates} mistakeCounts={mistakeCounts} completedUnitIds={completedUnitIds} lockedUnitIds={lockedUnitIds} buddy={buddy} />
        )}
        {themed.length > 0 && vocabulary.length > 0 && <details className="more-units">
          <summary className="more-units-head">
            <Riso name="notebook" size={30} />
            <span className="grow">专项词汇练习</span>
            <Riso name="chevronDown" size={20} plain className="unit-caret" />
          </summary>
          <ForestPath units={vocabulary} progress={progress} examGates={examGates} mistakeCounts={mistakeCounts} completedUnitIds={completedUnitIds} lockedUnitIds={lockedUnitIds} buddy={buddy} />
        </details>}
      </section>

      <aside className="home-more stack">
        {user && hud && <StreakCard streak={hud.streak} lit={hud.streakLit} week={week} />}
        {user && hud && <LevelCard totalXp={hud.totalXp} />}
        <Link href="/dictionary" className="card card--tight row-link" data-testid="home-dictionary-link">
          <Riso name="book" size={34} />
          <div className="grow">
            <p className="row-title">手语词库</p>
          </div>
          <Riso name="arrowRight" size={20} plain className="go" />
        </Link>
      </aside>
    </div>
  )
}

function GuestInvite() {
  return (
    <div className="card card--plate invite" style={{ '--plate': 'var(--color-leaf)' } as CSSProperties}>
      <Mascot name="squirrel" className="h-24 w-24 bob" />
      <div>
        <h2 className="invite-title">一关一关，学会手语</h2>
        <div className="btn-row">
          <Link href="/login" className={buttonClass('primary', 'lg')}>开始学习</Link>
        </div>
      </div>
    </div>
  )
}
