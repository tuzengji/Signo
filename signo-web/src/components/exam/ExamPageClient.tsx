'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ExamFlow } from '@/components/exam/ExamFlow'
import { ExamCompletion } from '@/components/exam/ExamCompletion'

type PassResult = { clearedLessonIds: string[]; lessonsCleared: number; xpDelta: number; leavesDelta: number }

export function ExamPageClient({ unitId, unitTitle }: { unitId: string; unitTitle: string }) {
  const router = useRouter()
  const [result, setResult] = useState<PassResult | null>(null)

  if (result) {
    return (
      <div className="quiz-screen items-center justify-center">
        <ExamCompletion
          unitTitle={unitTitle}
          lessonsCleared={result.lessonsCleared}
          xpDelta={result.xpDelta}
          leavesDelta={result.leavesDelta}
          onBack={() => router.push('/')}
        />
      </div>
    )
  }

  return <ExamFlow unitId={unitId} unitTitle={unitTitle} onPassed={setResult} />
}
