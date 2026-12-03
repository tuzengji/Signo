'use client'
import { useEffect, type CSSProperties } from 'react'
import { feel } from '@/lib/feel'
import { Confetti } from '@/components/ui/Confetti'
import { Button } from '@/components/ui/button'
import { Mascot } from '@/components/forest/Mascot'
import { Riso } from '@/components/ui/Riso'

export function ExamCompletion({
  unitTitle,
  lessonsCleared,
  xpDelta,
  leavesDelta,
  unlockedUnits = [],
  onBack,
}: {
  unitTitle: string
  lessonsCleared: number
  xpDelta: number
  leavesDelta: number
  unlockedUnits?: { id: string; title: string }[]
  onBack: () => void
}) {
  useEffect(() => { feel.levelUp() }, [])
  return (
    <div className="finish" data-testid="exam-pass">
      <Confetti />
      <Mascot name="deer" className="h-32 w-32 bob" />
      <h2 className="finish-title">综合复习通过 · {unitTitle}</h2>
      {lessonsCleared > 0 ? (
        <p className="finish-note">
          本单元已通关，完成了 <span className="num">{lessonsCleared}</span> 个未通关的关卡
        </p>
      ) : (
        <p className="finish-note">本章节本已全部通关，仅记录通过</p>
      )}
      <div className="finish-stats">
        <div className="stat stat--sun"><span className="stat-value" data-testid="exam-xp"><span className="num">+{xpDelta}</span> <small>XP</small></span><span className="stat-label">经验</span></div>
        <div className="stat stat--sky"><span className="stat-value"><span className="num">+{leavesDelta}</span> <Riso name="leaf" size={22} /></span><span className="stat-label">落叶</span></div>
      </div>
      {unlockedUnits.length > 0 && (
        <ul className="finish-news">
          {unlockedUnits.map((unit) => (
            <li key={unit.id} data-testid="unit-unlocked" style={{ '--plate': 'var(--color-leaf)', '--d': '.6s' } as CSSProperties}><Riso name="sprout" size={26} /> 新单元开了「{unit.title}」</li>
          ))}
        </ul>
      )}
      <Button onClick={onBack} size="lg" className="btn--block">回到森林</Button>
    </div>
  )
}
