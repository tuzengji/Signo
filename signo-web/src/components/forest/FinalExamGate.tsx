import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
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
      <p className="exam-passed" data-testid={`exam-gate-${unitId}-passed`}>
        <Riso name="check" size={18} plain /> 综合复习已通过 · <span className="num">{gate.passedAt}</span>
      </p>
    )
  }

  return (
    <div className="exam-gate" data-testid={`exam-gate-${unitId}-available`}>
      <Link href={`/exam/${unitId}`} className={buttonClass('secondary', 'md')}>
        <Riso name="scroll" size={22} /> 综合复习考验
      </Link>
      <p className="small muted">
        {EXAM_QUESTION_COUNT} 题全对通关本单元 · 答错重来 · 次数不限
      </p>
    </div>
  )
}
