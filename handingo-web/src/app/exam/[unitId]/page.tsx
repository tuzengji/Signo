import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { buttonClass } from '@/components/ui/button'
import { QuizStatus } from '@/components/learn/QuizChrome'
import { Mascot } from '@/components/forest/Mascot'
import { ExamPageClient } from '@/components/exam/ExamPageClient'
import { getSessionUser } from '@/lib/auth/session'
import { getExamUnit, isUnitUnlockedForUser } from '@/lib/curriculum/service'
import {
  decideExamGate,
  getUnitPassDate,
} from '@/lib/progress/finalExam'

export default async function ExamPage({
  params,
}: {
  params: Promise<{ unitId: string }>
}) {
  const { unitId } = await params
  const user = await getSessionUser()
  if (!user) redirect('/login')

  const unit = await getExamUnit(unitId)
  if (!unit) notFound()

  const unitPassDate = await getUnitPassDate(user.id, unitId)
  const gate = decideExamGate({ unitPassDate })

  if (gate.state === 'locked-passed') {
    return (
      <QuizStatus>
        <Mascot name="koala" className="h-28 w-28 bob" />
        <div>
          <h2 className="status-title">本章已通过</h2>
          <p className="small muted mt-2">通过日期：<span className="num">{gate.passedAt}</span></p>
        </div>
        <Link href="/" className={buttonClass('primary')}>回到森林</Link>
      </QuizStatus>
    )
  }

  if (!await isUnitUnlockedForUser(user.id, unitId)) {
    return (
      <QuizStatus>
        <Mascot name="squirrel" className="h-28 w-28 bob" />
        <h2 className="status-title" data-testid="exam-locked">先通关前面的单元</h2>
        <Link href="/" className={buttonClass('primary')}>回到森林</Link>
      </QuizStatus>
    )
  }

  return <ExamPageClient unitId={unitId} unitTitle={unit.title} />
}
