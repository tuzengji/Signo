'use client'
import { useEffect, useState, type CSSProperties } from 'react'
import { Button } from '@/components/ui/button'
import { Mascot, MASCOT_LABEL, TIER_MASCOT, type MascotName } from '@/components/forest/Mascot'
import { Riso } from '@/components/ui/Riso'
import { CountUp } from '@/components/ui/CountUp'
import { cn } from '@/lib/utils'
import { feel } from '@/lib/feel'
import { levelProgress } from '@/lib/progress/level'
import type { ClearLessonResult } from '@/lib/curriculum/learn.schema'

type Props = {
  result: ClearLessonResult
  onBack: () => void
  /** 「关卡完成」或「复习完成」等标题覆盖 */
  perfectTitle?: string
  passingTitle?: string
  /** 按钮文案 */
  backLabel?: string
  /** 这一关里最长连对了几题 */
  bestCombo?: number
}

/* 彩纸：24 片，位置是定好的（不用随机数，服务端和浏览器渲染出来一样） */
const COLOURS = ['var(--color-butter)', 'var(--color-leaf)', 'var(--color-heart)', 'var(--color-sky)', 'var(--color-lilac)', 'var(--color-peach)']
const CONFETTI = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2 + (i % 3) * 0.21
  const reach = 90 + ((i * 53) % 110)
  return {
    x: Math.round(Math.cos(angle) * reach * 1.25),
    y: Math.round(Math.sin(angle) * reach - 70),
    turn: (i % 2 ? 1 : -1) * (160 + ((i * 37) % 240)),
    colour: COLOURS[i % COLOURS.length],
    delay: 80 + (i % 6) * 35,
  }
})

export function CompletionScreen({
  result,
  onBack,
  perfectTitle = '完美通关！',
  passingTitle = '通关！',
  backLabel = '继续',
  bestCombo = 0,
}: Props) {
  const perfect = result.correct === result.total
  const mascot: MascotName = perfect ? 'fox' : 'squirrel'
  const streakMsg = streakBanner(result.streak)

  // 这一关一共到手多少 XP（含每日宝箱和小队加成），用来算出通关前的等级
  const bonus = (result.dailyQuest.event === 'just-crossed' ? result.dailyQuest.bonusXp : 0)
    + (result.teamBonuses ?? []).reduce((sum, team) => sum + team.xpCredited, 0)
  const before = levelProgress(Math.max(0, result.totalXp - result.xp - bonus))
  const after = levelProgress(result.totalXp)
  const levelledUp = after.level > before.level

  // 等级条先停在通关前的位置，再涨到现在的位置
  const [grown, setGrown] = useState(false)
  useEffect(() => {
    feel.finish()
    const timers = [1, 2, 3].filter((s) => s <= result.stars).map((s, i) => window.setTimeout(() => feel.star(i), 350 + s * 150))
    timers.push(window.setTimeout(() => setGrown(true), 900))
    if (levelledUp) timers.push(window.setTimeout(() => feel.levelUp(), 1500))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [result.stars, levelledUp])

  const news: { key: string; icon: Parameters<typeof Riso>[0]['name']; plate: string; text: string }[] = []
  if (streakMsg) news.push({ key: 'streak', icon: 'flame', plate: 'var(--color-peach)', text: streakMsg })
  if (result.dailyQuest.event === 'just-crossed') news.push({ key: 'quest', icon: 'chestOpen', plate: 'var(--color-butter)', text: `今日宝箱打开了 · +${result.dailyQuest.bonusXp} XP · +${result.dailyQuest.bonusLeaves} 落叶` })
  for (const team of result.teamBonuses ?? []) news.push({ key: team.teamId, icon: 'users', plate: 'var(--color-sky)', text: `《${team.teamName}》全员达成 · +${team.pctBps / 100}% · 你 +${team.xpCredited} XP` })
  for (const badge of result.badgesEarned ?? []) news.push({ key: badge.slug, icon: 'medal', plate: 'var(--color-lilac)', text: `获得徽章「${badge.title}」` })

  return (
    <div className="quiz quiz-screen">
      <div className="finish" data-testid="lesson-complete">
        <div className="confetti" aria-hidden>
          {CONFETTI.map((piece, i) => (
            <i key={i} style={{ '--x': `${piece.x}px`, '--y': `${piece.y}px`, '--r': `${piece.turn}deg`, '--c': piece.colour, '--d': `${piece.delay}ms` } as CSSProperties} />
          ))}
        </div>

        <Mascot name={mascot} className="h-32 w-32 bob" />
        <h1 className="finish-title">{perfect ? perfectTitle : passingTitle}</h1>

        <div className="finish-stars" aria-label={`${result.stars} 星`}>
          {[1, 2, 3].map((s) => (
            <span key={s} className={cn('finish-star', s <= result.stars && 'is-lit')} style={{ '--d': `${200 + s * 150}ms` } as CSSProperties}>
              <Riso name="star" size={52} plain={s > result.stars} />
            </span>
          ))}
        </div>

        <div className="finish-stats">
          <div className="stat stat--sun" style={{ '--d': '.35s' } as CSSProperties}>
            <span className="stat-value" data-testid="xp-gain"><span className="num">+<CountUp to={result.xp} delay={450} /></span> <small>XP</small></span>
            <span className="stat-label">经验</span>
          </div>
          <div className="stat stat--leaf" style={{ '--d': '.45s' } as CSSProperties}>
            <span className="stat-value num">{result.correct}/{result.total}</span>
            <span className="stat-label">答对</span>
          </div>
          <div className="stat stat--sky" style={{ '--d': '.55s' } as CSSProperties} data-testid="leaves-gain">
            <span className="stat-value"><span className="num">+<CountUp to={result.leavesEarned} delay={650} /></span> <Riso name="leaf" size={22} /></span>
            <span className="stat-label">落叶</span>
          </div>
          {bestCombo >= 3 ? (
            <div className="stat stat--flame" style={{ '--d': '.65s' } as CSSProperties} data-testid="best-combo">
              <span className="stat-value"><Riso name="flame" size={22} /> <span className="num">{bestCombo}</span></span>
              <span className="stat-label">最高连对</span>
            </div>
          ) : (
            <div className="stat stat--flame" style={{ '--d': '.65s' } as CSSProperties}>
              <span className="stat-value"><Riso name="flame" size={22} /> <span className="num">{result.streak.currentStreak}</span><small>天</small></span>
              <span className="stat-label">连胜</span>
            </div>
          )}
        </div>

        <div className={cn('levelup', levelledUp && 'is-up')} style={{ '--d': '.75s' } as CSSProperties} data-testid="level-progress">
          {levelledUp && (
            <p className="levelup-banner" data-testid="level-up">
              <Mascot name={TIER_MASCOT[after.level]} bare className="h-12 w-12" />
              升级了！遇见{MASCOT_LABEL[TIER_MASCOT[after.level]]} <span className="num">L{after.level}</span>
            </p>
          )}
          <div className="level">
            <p className="level-head">
              <span>{MASCOT_LABEL[TIER_MASCOT[after.level]]} <span className="num">L{after.level}</span></span>
              <span className="level-next">{after.max ? '已经走到森林最深处' : <>再攒 <span className="num">{after.remaining}</span> XP 升级</>}</span>
            </p>
            <div className="meter meter--sun" role="progressbar" aria-label="等级进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={after.percent}>
              <span className="meter-fill" style={{ width: `${grown ? after.percent : levelledUp ? 0 : before.percent}%` }} />
            </div>
          </div>
        </div>

        {news.length > 0 && (
          <ul className="finish-news">
            {news.map((item, i) => (
              <li key={item.key} style={{ '--plate': item.plate, '--d': `${0.85 + i * 0.1}s` } as CSSProperties}><Riso name={item.icon} size={26} /> {item.text}</li>
            ))}
          </ul>
        )}

        <Button size="lg" className="btn--block" onClick={onBack}>{backLabel}</Button>
      </div>
    </div>
  )
}

function streakBanner(s: ClearLessonResult['streak']): string | null {
  if (s.event === 'started') return '连胜第 1 天，火点起来了'
  if (s.event === 'continued') {
    if (s.currentStreak === s.bestStreak && s.currentStreak >= 3) return `连胜 ${s.currentStreak} 天，刷新了你的最长纪录`
    return `连胜 ${s.currentStreak} 天`
  }
  if (s.event === 'reset') return '火重新点起来了，从今天再数'
  return null
}
