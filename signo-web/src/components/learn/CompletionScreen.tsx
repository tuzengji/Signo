'use client'
import type { CSSProperties } from 'react'
import { Button } from '@/components/ui/button'
import { Mascot, type MascotName } from '@/components/forest/Mascot'
import { Riso } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'
import type { ClearLessonResult } from '@/lib/curriculum/learn.schema'

type Props = {
  result: ClearLessonResult
  onBack: () => void
  /** "关卡完成"或"复习完成"等标题覆盖 */
  perfectTitle?: string
  passingTitle?: string
  /** 按钮文案 */
  backLabel?: string
}

const LEAVES = [
  { left: '6%', delay: '0s', size: 30, turn: -24, colour: 'var(--color-leaf)' },
  { left: '22%', delay: '.9s', size: 22, turn: 14, colour: 'var(--color-butter)' },
  { left: '48%', delay: '1.6s', size: 20, turn: -8, colour: 'var(--color-peach)' },
  { left: '72%', delay: '.4s', size: 26, turn: 28, colour: 'var(--color-leaf)' },
  { left: '90%', delay: '1.2s', size: 22, turn: -16, colour: 'var(--color-sky)' },
]

export function CompletionScreen({
  result,
  onBack,
  perfectTitle = '叶落满径',
  passingTitle = '又有一片叶子落下',
  backLabel = '回到森林',
}: Props) {
  const perfect = result.correct === result.total
  const mascot: MascotName = perfect ? 'fox' : 'squirrel'
  const streakMsg = streakBanner(result.streak)

  return (
    <div className="quiz quiz-screen">
      <div className="finish" data-testid="lesson-complete">
        <div className="finish-leaves" aria-hidden>
          {LEAVES.map((leaf, i) => (
            <span key={i} style={{ left: leaf.left, animationDelay: leaf.delay, '--turn': `${leaf.turn}deg`, '--leaf': leaf.colour } as CSSProperties}>
              <svg viewBox="0 0 48 48" width={leaf.size} height={leaf.size}>
                <path d="M12 39C10 23 20 10 41 9C42 28 32 40 12 39Z" fill="var(--leaf)" />
                <path d="M10 38C8 22 18 9 39 8C40 27 30 39 10 38ZM10 38C18 30 26 22 33 15" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          ))}
        </div>

        <Mascot name={mascot} className="h-32 w-32 bob" />
        <h1 className="finish-title">{perfect ? perfectTitle : passingTitle}</h1>
        <p className="finish-note">{perfect ? '全部答对，林子给你鼓掌' : '慢慢来，树也没有一次就长高'}</p>

        <div className="finish-stars" aria-label={`${result.stars} 星`}>
          {[1, 2, 3].map((s) => (
            <span key={s} className={cn('finish-star', s <= result.stars && 'is-lit')} style={{ '--d': `${200 + s * 150}ms` } as CSSProperties}>
              <Riso name="star" size={46} plain={s > result.stars} />
            </span>
          ))}
        </div>

        <div className="finish-stats">
          <Stat label="答对" value={`${result.correct} / ${result.total}`} />
          <Stat label="获得" value={`+${result.xp} XP`} accent testId="xp-gain" />
          <div className="stat" data-testid="leaves-gain">
            <span className="stat-value"><span className="num">+{result.leavesEarned}</span> <Riso name="leaf" size={22} /></span>
            <span className="stat-label">落叶</span>
          </div>
          <Stat label="连胜" value={`${result.streak.currentStreak} 天`} />
        </div>

        {(streakMsg || result.dailyQuest.event === 'just-crossed' || result.teamBonuses?.length > 0 || !!result.badgesEarned?.length) && (
          <ul className="finish-news">
            {streakMsg && <li><Riso name="flame" size={24} /> {streakMsg}</li>}
            {result.dailyQuest.event === 'just-crossed' && (
              <li><Riso name="gift" size={24} /> 每日任务达成 · +{result.dailyQuest.bonusXp} XP · +{result.dailyQuest.bonusLeaves} 落叶</li>
            )}
            {result.teamBonuses?.map((tb) => (
              <li key={tb.teamId}><Riso name="users" size={24} /> 《{tb.teamName}》全员达成 · +{tb.pctBps / 100}% · 你 +{tb.xpCredited} XP</li>
            ))}
            {result.badgesEarned?.map((badge) => (
              <li key={badge.slug}><Riso name="medal" size={24} /> 获得徽章「{badge.title}」</li>
            ))}
          </ul>
        )}

        <Button size="lg" className="btn--block" onClick={onBack}>{backLabel}</Button>
      </div>
    </div>
  )
}

function Stat({ label, value, accent = false, testId }: { label: string; value: string; accent?: boolean; testId?: string }) {
  return (
    <div className={cn('stat', accent && 'stat--accent')}>
      <span data-testid={testId} className="stat-value num">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  )
}

function streakBanner(s: ClearLessonResult['streak']): string | null {
  if (s.event === 'started') return '连胜第 1 天，林子记住了你的脚印。'
  if (s.event === 'continued') {
    if (s.currentStreak === s.bestStreak && s.currentStreak >= 3) return `连胜 ${s.currentStreak} 天！打破你自己最好成绩。`
    return `连胜 ${s.currentStreak} 天`
  }
  if (s.event === 'reset') return '重新点起火苗，从今天再数。'
  return null
}
