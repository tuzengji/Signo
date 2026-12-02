import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Mascot } from '@/components/forest/Mascot'
import { ExamPageClient } from '@/components/exam/ExamPageClient'
import { getSessionUser } from '@/lib/auth/session'
import { getExamUnit } from '@/lib/curriculum/service'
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
      <div className="quiz-screen items-center justify-center">
        <Card density="cozy" className="text-center space-y-3">
          <Mascot name="koala" className="h-20 w-20 mx-auto text-moss" />
          <h2 className="brush-text text-[22px] text-ink">本章已通过</h2>
          <p className="text-[13px] text-bark/65">通过日期：{gate.passedAt}</p>
          <Link href="/"><Button>回到森林</Button></Link>
        </Card>
      </div>
    )
  }

  return <ExamPageClient unitId={unitId} unitTitle={unit.title} />
}
