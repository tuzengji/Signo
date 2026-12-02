import { z } from 'zod'
import { PK_DIFFICULTY_KEYS } from './difficulty'
import { ACTIVITY_LIMITS, DEFAULT_ACTIVITY_COUNT, MAX_ACTIVITY_COUNT } from './activityConfig'

const Theme = z.enum(['综合日常', '常用语', '数字', '身体'])
const Difficulty = z.enum(PK_DIFFICULTY_KEYS)

export const RoomCode = z.string().regex(/^\d{4}$/)

export const RoomCreateInput = z.object({
  theme: Theme.default('综合日常'),
  difficulty: Difficulty.default('seedling'),
})

export const RoomConfigInput = z.object({
  theme: Theme.optional(),
  difficulty: Difficulty.optional(),
})

export const ActivityInput = z.object({
  difficulty: z.enum(PK_DIFFICULTY_KEYS).default('seedling'),
  count: z.number().int().min(1).max(MAX_ACTIVITY_COUNT).default(DEFAULT_ACTIVITY_COUNT),
}).refine(input => input.count <= ACTIVITY_LIMITS[input.difficulty], { path: ['count'], message: '题数超过该难度的词库数量' })

export const AnswerInput = z.object({
  qIndex: z.number().int().min(0).max(14),
  choice: z.number().int().min(0).max(3),
})
