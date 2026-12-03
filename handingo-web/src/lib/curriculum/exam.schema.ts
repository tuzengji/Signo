import { z } from 'zod'
import { EXAM_QUESTION_COUNT } from '@/config/exam'

export const ExamPoolInput = z.object({ unitId: z.string().min(1) })

export const ExamPassInput = ExamPoolInput.extend({
  practiceId: z.string().min(1).max(150).optional(),
  answers: z.array(z.object({
    questionId: z.string().min(1),
    choice: z.number().int().min(0).max(3),
  })).length(EXAM_QUESTION_COUNT),
})

export type ExamAnswer = z.infer<typeof ExamPassInput>['answers'][number]
