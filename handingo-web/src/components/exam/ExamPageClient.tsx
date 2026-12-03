'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ExamFlow } from '@/components/exam/ExamFlow'
import { ExamCompletion } from '@/components/exam/ExamCompletion'
import { QuizStatus } from '@/components/learn/QuizChrome'

type PassResult = { clearedLessonIds: string[]; lessonsCleared: number; xpDelta: number; leavesDelta: number; unlockedUnits?: { id: string; title: string }[] }

export function ExamPageClient({ unitId, unitTitle }: { unitId: string; unitTitle: string }) {
  const router = useRouter()
  const [result, setResult] = useState<PassResult | null>(null)

  if (result) {
    return (
      <QuizStatus>
        <ExamCompletion
          unitTitle={unitTitle}
          lessonsCleared={result.lessonsCleared}
          xpDelta={result.xpDelta}
          unlockedUnits={result.unlockedUnits ?? []}
          leavesDelta={result.leavesDelta}
          onBack={() => router.push('/')}
        />
      </QuizStatus>
    )
  }

  return <ExamFlow unitId={unitId} unitTitle={unitTitle} onPassed={setResult} />
}
