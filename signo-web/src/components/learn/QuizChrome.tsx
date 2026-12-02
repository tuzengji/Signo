import type { ReactNode } from 'react'
import { Riso } from '@/components/ui/Riso'

/** 答题页顶部：返回、进度和题数。闯关、复习、综合考验共用。 */
export function QuizTop({ backLabel, onBack, total, completed, current = Math.min(completed + 1, total), context, countTestId }: {
  backLabel: string
  onBack: () => void
  total: number
  completed: number
  /** 正在做第几题；不给时取已完成数加一 */
  current?: number
  /** 进度条前的一小段说明，例如「医院 · 综合复习」 */
  context?: string
  countTestId?: string
}) {
  return (
    <div className="quiz-top quiz-topbar">
      <button type="button" className="icon-btn quiz-close-button" aria-label={backLabel} onClick={onBack}>
        <Riso name="arrowLeft" size={20} plain />
      </button>
      {context && <span className="quiz-context">{context}</span>}
      <div className="meter quiz-progress" role="progressbar" aria-label="答题进度" aria-valuemin={0} aria-valuemax={total} aria-valuenow={completed}>
        <span className="meter-fill" style={{ width: `${total ? (completed / total) * 100 : 0}%` }} />
      </div>
      <span className="quiz-count num" data-testid={countTestId}>{current}/{total}</span>
    </div>
  )
}

/** 加载中、出错、没有题目时占满一屏的提示。 */
export function QuizStatus({ children, loading = false }: { children: ReactNode; loading?: boolean }) {
  return (
    <div className="quiz quiz-screen">
      <div className="quiz-status" role={loading ? 'status' : undefined}>
        {loading && <span className="loader" aria-hidden><Riso name="leaf" size={44} /></span>}
        {children}
      </div>
    </div>
  )
}
