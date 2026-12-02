import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { EXAM_QUESTION_COUNT } from '@/config/exam'
import type { ExamGate } from '@/lib/progress/finalExam'

export function FinalExamGate({
  unitId,
  gate,
}: {
  unitId: string
  gate: ExamGate
}) {
  if (gate.state === 'locked-passed') {
    return (
      <div
        className="season-exam-status mt-2 mx-auto w-fit rounded-full px-4 py-1.5 text-[12px]"
        data-testid={`exam-gate-${unitId}-passed`}
      >
        ✓ 综合复习已通过 · {gate.passedAt}
      </div>
    )
  }

  return (
    <div className="mt-3 text-center" data-testid={`exam-gate-${unitId}-available`}>
      <Link href={`/exam/${unitId}`}>
        <Button variant="ink" size="md" className="season-exam-button">
          📜 综合复习考验
        </Button>
      </Link>
      <p className="mt-1.5 text-[11px] text-bark/65">
        {EXAM_QUESTION_COUNT} 题全对通关本单元 · 答错重来 · 次数不限
      </p>
    </div>
  )
}
