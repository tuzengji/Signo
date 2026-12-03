import { z } from 'zod'

export const MistakeInput = z.object({
  questionId: z.string().min(1).max(200),
  saved: z.boolean(),
})
