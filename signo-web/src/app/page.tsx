import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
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
import { ForestSticker } from '@/components/forest/ForestSticker'
import { DailyQuestBanner } from '@/components/home/DailyQuestBanner'
import { getChapterMistakeCounts } from '@/lib/vocabulary/service'
import { sentenceChapters } from '@/lib/sentences/chapters'

export default async function Home() {
  const [tree, user] = await Promise.all([getLessonTree(), getSessionUser()])
  const progress = user ? await getLessonProgressMap(user.id) : {}
  const userProgress = user ? await getUserProgress(user.id) : null
  const mistakeCounts = user ? await getChapterMistakeCounts(user.id) : {}
  const completedUnitIds = user ? await getCompletedUnitIds(user.id) : []
  const themedIds = new Set(sentenceChapters.map((chapter) => chapter.mainUnitId))
  const themed = tree.filter((entry) => themedIds.has(entry.unit.id))
  const vocabulary = tree.filter((entry) => !themedIds.has(entry.unit.id))

  let examGates: Record<string, ExamGate> | undefined
  if (user) {
    const passes = await listUnitPasses(user.id)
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
    <div className="py-6 space-y-5 bloom-in">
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

      <Link href="/dictionary" className="paper flex items-center justify-between gap-3 rounded-2xl border border-moss/20 px-4 py-3 hover:border-moss/50 transition-colors" data-testid="home-dictionary-link">
        <div>
          <span className="text-[15px] font-medium text-ink">手语词库</span>
          <p className="mt-0.5 text-[12px] text-bark/65">查词语、看手势，探索美术、计算机与体育表达。</p>
        </div>
        <span className="shrink-0 text-moss" aria-hidden>→</span>
      </Link>

      <PathHeading />

      {tree.length === 0 ? (
        <Card><p className="text-bark/70">森林里还没有课程，稍后再来。</p></Card>
      ) : (
        <ForestPath units={themed.length ? themed : tree} progress={progress} examGates={examGates} mistakeCounts={mistakeCounts} completedUnitIds={completedUnitIds} />
      )}
      {themed.length > 0 && vocabulary.length > 0 && <details className="paper rounded-2xl border border-moss/20 p-4">
        <summary className="cursor-pointer font-medium text-ink">专项词汇练习</summary>
        <div className="mt-4"><ForestPath units={vocabulary} progress={progress} examGates={examGates} mistakeCounts={mistakeCounts} completedUnitIds={completedUnitIds} /></div>
      </details>}

      <FooterNote />
    </div>
  )
}

function PathHeading() {
  return (
    <div className="text-center pt-4 pb-1 relative">
      <ForestSticker name="spring-bird" className="absolute -top-5 right-0 h-16 w-20 opacity-90 rotate-3" />
      <ForestSticker name="summer-fireflies" className="absolute -top-3 left-1 h-16 w-16 opacity-85 -rotate-6" />
      <div className="inline-flex items-center gap-2">
        <ForestSticker name="autumn-squirrel" className="h-8 w-9 opacity-85 -rotate-6" />
        <h2 className="brush-text text-[27px]">森林之路</h2>
        <ForestSticker name="summer-butterfly" className="h-8 w-9 opacity-85 rotate-12" />
      </div>
    </div>
  )
}

function GuestInvite() {
  return (
    <Card tilt="right" tape density="loose" className="mx-1 overflow-hidden">
      <ForestSticker name="spring-fox" className="absolute -top-8 -right-7 h-24 w-24 opacity-30 rotate-12" />
      <ForestSticker name="autumn-bird" className="absolute -bottom-4 left-0 h-20 w-24 opacity-25 -rotate-6" />
      <div className="flex items-start gap-4">
        <ForestSticker name="spring-squirrel" className="h-24 w-24 shrink-0 animal-bob" />
        <div className="flex-1">
          <h2 className="brush-text text-[22px] leading-tight">
            林子里<span className="text-moss">留一把椅子</span>给你
          </h2>
          <p className="text-[13px] text-bark/70 leading-6 mt-2">
            起个名字，就能看见属于你的小动物。每学会一个手语，就有一片叶子为你落下。
          </p>
          <div className="mt-4 flex gap-2">
            <Link href="/register"><Button size="md">创建小屋</Button></Link>
            <Link href="/login"><Button size="md" variant="ink">已经有名字</Button></Link>
          </div>
        </div>
      </div>
    </Card>
  )
}

function FooterNote() {
  return (
    <div className="pt-6 text-center space-y-2 opacity-85 relative">
      <ForestSticker name="winter-bird" className="absolute -bottom-1 -left-2 h-16 w-20 opacity-65" />
      <ForestSticker name="winter-pinecone" className="absolute -bottom-3 -right-2 h-16 w-20 opacity-70" />
      <div className="flex justify-center items-end gap-3">
        <ForestSticker name="autumn-mushrooms" className="h-20 w-28 opacity-85" />
        <ForestSticker name="summer-butterfly" className="h-10 w-12 opacity-75" />
      </div>
    </div>
  )
}
