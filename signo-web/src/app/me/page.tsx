import { redirect } from 'next/navigation'
import Link from 'next/link'
import { withBasePath } from '@/lib/basePath'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { SketchDivider } from '@/components/forest/SketchDivider'
import { Mascot, TIER_MASCOT, MASCOT_LABEL } from '@/components/forest/Mascot'
import { StreakFlame } from '@/components/forest/StreakFlame'
import { LeafCoin } from '@/components/forest/LeafCoin'
import { Vine } from '@/components/forest/Vine'
import { Berry } from '@/components/forest/Berry'
import { getSessionUser } from '@/lib/auth/session'
import { getUserProgress } from '@/lib/progress/service'
import { listFriends } from '@/lib/social/service'
import { listMyTeams } from '@/lib/teams/service'
import { cn } from '@/lib/utils'

export default async function MePage() {
  const user = await getSessionUser()
  if (!user) redirect('/login')

  const [progress, friends, teams] = await Promise.all([
    getUserProgress(user.id),
    listFriends(user.id),
    listMyTeams(user.id),
  ])

  const mascot = TIER_MASCOT[Math.min(Math.max(progress.tier, 1), 7)]

  return (
    <div className="page-forest-shell page-forest-me py-6 space-y-5 bloom-in">
      <Card tilt="left" tape density="cozy" className="overflow-visible">
        {/* vine draping from top-right + berry cluster pinned at top-left of card */}
        <Vine className="absolute -top-3 -right-2 w-10 h-28 opacity-85 pointer-events-none z-10" mirror />
        <Berry className="absolute -top-4 -left-3 w-12 h-14 opacity-90 pointer-events-none -rotate-[8deg] z-10" />
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <span
              className="absolute inset-0 rounded-full -z-0"
              style={{ background: 'radial-gradient(circle, rgba(143,166,127,0.4) 0%, transparent 70%)' }}
            />
            <Mascot name={mascot} className="h-20 w-20 text-bark relative" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="brush-text text-[24px] leading-tight truncate">{user.nickname}</h1>
            <p className="text-[12px] text-bark/60 mt-0.5">
              <span className="text-moss font-medium">{MASCOT_LABEL[mascot]}</span> · L{progress.tier}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-oat border border-bark/15 px-3 py-1">
                <span className="text-[10px] tracking-[0.2em] uppercase text-bark/50">好友码</span>
                <span className="text-[12px] tracking-[0.25em] text-ink font-medium tabular-nums">
                  {user.friendCode}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-moss/12 border border-moss/30 px-3 py-1 text-[12px] text-ink">
                <LeafCoin iconOnly size={16} />
                <span className="tabular-nums font-medium">{progress.leaves}</span>
                <span className="text-bark/55 text-[11px]">落叶</span>
              </div>
            </div>
          </div>
        </div>

        <SketchDivider className="my-4" />

        <div className="grid grid-cols-3 gap-2">
          <Stat label="今日" value={`+${progress.todayXp}`} unit="XP" accent />
          <Stat label="累计" value={progress.totalXp.toString()} unit="XP" />
          <Stat label="本周" value={progress.weeklyXp.toString()} unit="XP" />
          <FlameStat days={progress.currentStreak} />
          <Stat label="最长" value={`${progress.bestStreak}`} unit="天" />
          <Stat label="通关" value={progress.lessonsClearedTotal.toString()} unit="次" />
        </div>
      </Card>

      <Section title="练习" hint="拾起你错过的">
        <ul className="space-y-2">
          <li>
            <Link href="/dictionary" className="flex items-center justify-between rounded-[14px] px-3 py-3 bg-cream/70 border border-bark/10 text-[13px] text-ink" data-testid="me-dictionary-link">
              <span>📖 手语词库 · 查词与动作说明</span><span className="text-moss">→</span>
            </Link>
          </li>
          <li>
            <Link
              href="/wordbook"
              className="group flex items-center gap-3 rounded-[14px] px-3 py-2 bg-cream/70 hover:bg-cream hover:-translate-y-[1px] transition-all border border-bark/10"
              data-testid="me-mistakes-link"
            >
              <span className="h-9 w-9 shrink-0 rounded-full bg-ochre/15 flex items-center justify-center text-ochre">
                📓
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] text-ink">词语本</div>
                <div className="text-[10px] text-bark/55">错词与已学词语，都收在这里</div>
              </div>
              <span className="text-[12px] text-hazel">→</span>
            </Link>
          </li>
          <li>
            <Link
              href="/review"
              className="group flex items-center gap-3 rounded-[14px] px-3 py-2 bg-cream/70 hover:bg-cream hover:-translate-y-[1px] transition-all border border-bark/10"
              data-testid="me-review-link"
            >
              <span className="h-9 w-9 shrink-0 rounded-full bg-moss/15 flex items-center justify-center text-moss">
                🌿
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] text-ink">今日复习</div>
                <div className="text-[10px] text-bark/55">巩固错词与到期的词语</div>
              </div>
              <span className="text-[12px] text-hazel">→</span>
            </Link>
          </li>
        </ul>
      </Section>

      <Section
        title="团队协作"
        hint={`${teams.length} 支`}
        href="/teams"
        hrefLabel="管理团队 →"
      >
        {teams.length === 0 ? (
          <Card density="tight" className="text-center py-3">
            <p className="text-[13px] text-bark/70 mb-2">
              组 2–4 人小队，全员完成每日任务，全员 XP +19~21% 加成。
            </p>
            <Link href="/teams/new" className="inline-block">
              <Button size="sm">创建第一个队伍 →</Button>
            </Link>
          </Card>
        ) : (
          <ul className="space-y-2">
            {teams.slice(0, 2).map((t) => (
              <li key={t.id}>
                <Link
                  href={`/teams/${t.id}`}
                  className="group block rounded-[14px] px-3 py-2 bg-cream/70 hover:bg-cream hover:-translate-y-[1px] transition-all border border-bark/10"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] text-ink font-medium truncate flex-1">{t.name}</span>
                    <span className={cn(
                      'text-[10px] tracking-[0.2em] uppercase shrink-0',
                      t.bonusSettledToday ? 'text-moss' : 'text-bark/50',
                    )}>
                      {t.bonusSettledToday ? '今日 ✓' : `${t.todayCompletedCount}/${t.memberCount}`}
                    </span>
                    <span className="text-[12px] text-hazel">→</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="林友"
        hint={`已加 ${friends.length}`}
        href="/friends"
        hrefLabel="管理林友 →"
      >
        {friends.length === 0 ? (
          <Card density="tight" className="text-center text-[13px] text-bark/60 py-3">
            还没有林友。把好友码分享给身边的朋友。
          </Card>
        ) : (
          <ul className="space-y-2">
            {friends.slice(0, 3).map((f) => {
              const m = TIER_MASCOT[Math.min(Math.max(f.tier, 1), 7)]
              return (
                <li key={f.id}>
                  <Link
                    href={`/profile/${f.friendCode}`}
                    className="group flex items-center gap-3 rounded-[14px] px-3 py-2 bg-cream/70 hover:bg-cream hover:-translate-y-[1px] transition-all border border-bark/10"
                  >
                    <Mascot name={m} className="h-8 w-8 text-bark shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] text-ink truncate">{f.nickname}</div>
                      <div className="text-[10px] text-bark/55">本周 {f.weeklyXp} XP</div>
                    </div>
                    <span className="text-[12px] text-hazel">→</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      <SketchDivider className="opacity-50" />

      <div className="grid grid-cols-2 gap-2">
        <Link href={`/profile/${user.friendCode}`}>
          <Button variant="ink" className="w-full">公开主页</Button>
        </Link>
        <form action={withBasePath('/api/auth/logout')} method="post">
          <Button type="submit" variant="ink" className="w-full text-ochre border-ochre/40">
            退出登录
          </Button>
        </form>
      </div>
    </div>
  )
}

function Section({
  title, hint, href, hrefLabel, children,
}: {
  title: string
  hint?: string
  href?: string
  hrefLabel?: string
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="text-[14px] font-medium text-ink">
          {title}
          {hint && <span className="ml-2 text-[11px] text-bark/45 font-normal">{hint}</span>}
        </h2>
        {href && hrefLabel && (
          <Link href={href} className="text-[12px] text-moss hover:text-hazel">{hrefLabel}</Link>
        )}
      </div>
      {children}
    </section>
  )
}

function Stat({ label, value, unit, accent = false }: { label: string; value: string; unit: string; accent?: boolean }) {
  return (
    <div className="rounded-[12px] bg-oat/50 border border-bark/10 px-2 py-2.5 text-center">
      <div className="text-[10px] tracking-[0.2em] uppercase text-bark/50">{label}</div>
      <div className={`mt-1 leading-none tabular-nums font-medium ${accent ? 'text-[20px] text-hazel' : 'text-[18px] text-ink'}`}>
        {value}
      </div>
      <div className="text-[10px] text-bark/45 mt-0.5">{unit}</div>
    </div>
  )
}

function FlameStat({ days }: { days: number }) {
  return (
    <div className="rounded-[12px] bg-oat/50 border border-bark/10 px-2 py-2.5 flex flex-col items-center justify-center">
      <div className="text-[10px] tracking-[0.2em] uppercase text-bark/50">连胜</div>
      <div className="mt-1 flex items-center justify-center"><StreakFlame days={days} /></div>
    </div>
  )
}
