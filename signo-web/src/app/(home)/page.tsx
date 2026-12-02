import Link from 'next/link'
import type { CSSProperties } from 'react'
import { buttonClass } from '@/components/ui/button'
import { Riso, Scribble } from '@/components/ui/Riso'
import { getCompletedUnitIds, getLessonTree } from '@/lib/curriculum/service'
import { getSessionUser } from '@/lib/auth/session'
import { getLessonProgressMap, getUserProgress } from '@/lib/progress/service'
import {
  decideExamGate,
  listUnitPasses,
  type ExamGate,
} from '@/lib/progress/finalExam'
import { ECONOMY } from '@/config/economy'
import { ForestPath } from '@/components/forest/ForestPath'
import { Mascot } from '@/components/forest/Mascot'
import { DailyQuestBanner } from '@/components/home/DailyQuestBanner'
import { getChapterMistakeCounts } from '@/lib/vocabulary/service'
import { sentenceChapters } from '@/lib/sentences/chapters'

export default async function Home() {
  const [tree, user] = await Promise.all([getLessonTree(), getSessionUser()])
  const [progress, userProgress, mistakeCounts, completedUnitIds, passes] = user
    ? await Promise.all([
      getLessonProgressMap(user.id), getUserProgress(user.id), getChapterMistakeCounts(user.id),
      getCompletedUnitIds(user.id), listUnitPasses(user.id),
    ])
    : [{}, null, {}, [], []]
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
      <aside className="home-aside stack">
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

        <Link href="/dictionary" className="card card--tight row-link" data-testid="home-dictionary-link">
          <Riso name="book" size={34} />
          <div className="grow">
            <p className="row-title">手语词库</p>
            <p className="row-note">查词语、看手势，探索美术、计算机与体育表达。</p>
          </div>
          <Riso name="arrowRight" size={20} plain className="go" />
        </Link>
      </aside>

      <section className="home-main">
        <div className="page-head">
          <h1 className="page-title">森林之路<Scribble draw /></h1>
        </div>

        {tree.length === 0 ? (
          <p className="empty">森林里还没有课程，稍后再来。</p>
        ) : (
          <ForestPath units={themed.length ? themed : tree} progress={progress} examGates={examGates} mistakeCounts={mistakeCounts} completedUnitIds={completedUnitIds} />
        )}
        {themed.length > 0 && vocabulary.length > 0 && <details className="more-units">
          <summary className="more-units-head">
            <Riso name="notebook" size={30} />
            <span className="grow">专项词汇练习</span>
            <Riso name="chevronDown" size={20} plain className="unit-caret" />
          </summary>
          <ForestPath units={vocabulary} progress={progress} examGates={examGates} mistakeCounts={mistakeCounts} completedUnitIds={completedUnitIds} navLabel="专项词汇" />
        </details>}
      </section>
    </div>
  )
}

function GuestInvite() {
  return (
    <div className="card card--plate invite" style={{ '--plate': 'var(--color-leaf)' } as CSSProperties}>
      <Mascot name="squirrel" className="h-24 w-24 bob" />
      <div>
        <h2 className="invite-title">林子里留一把椅子给你</h2>
        <p className="invite-text">
          起个名字，就能看见属于你的小动物。每学会一个手语，就有一片叶子为你落下。
        </p>
        <div className="btn-row">
          <Link href="/register" className={buttonClass('primary')}>创建小屋</Link>
          <Link href="/login" className={buttonClass('ink')}>已经有名字</Link>
        </div>
      </div>
    </div>
  )
}
