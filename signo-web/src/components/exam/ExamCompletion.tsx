'use client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Mascot } from '@/components/forest/Mascot'

export function ExamCompletion({
  unitTitle,
  lessonsCleared,
  xpDelta,
  leavesDelta,
  onBack,
}: {
  unitTitle: string
  lessonsCleared: number
  xpDelta: number
  leavesDelta: number
  onBack: () => void
}) {
  return (
    <Card density="cozy" className="text-center space-y-3" data-testid="exam-pass">
      <Mascot name="deer" className="h-24 w-24 mx-auto text-moss animal-bob" />
      <h2 className="brush-text text-[26px] text-ink">综合复习通过 · {unitTitle}</h2>
      {lessonsCleared > 0 ? (
        <p className="text-[14px] text-bark/75">
          本单元已通关，完成了 <span className="text-hazel font-medium">{lessonsCleared}</span> 个未通关的关卡
        </p>
      ) : (
        <p className="text-[13px] text-bark/55">本章节本已全部通关，仅记录通过</p>
      )}
      <div className="flex items-center justify-center gap-6 text-[13px]">
        <span className="text-moss" data-testid="exam-xp">+{xpDelta} XP</span>
        <span className="text-hazel">+{leavesDelta} 落叶</span>
      </div>
      <Button onClick={onBack} className="w-full">回到森林</Button>
    </Card>
  )
}
