import { z } from 'zod'
import { PK_DIFFICULTY_KEYS } from './difficulty'
import { DEFAULT_ACTIVITY_COUNT, MAX_ACTIVITY_COUNT } from './activityConfig'

const Difficulty = z.enum(PK_DIFFICULTY_KEYS)

export const RoomCode = z.string().regex(/^\d{4}$/)

export const RoomCreateInput = z.object({
  difficulty: Difficulty.default('seedling'),
})

export const RoomConfigInput = z.object({
  difficulty: Difficulty.optional(),
})

export const ActivityInput = z.object({
  difficulty: z.enum(PK_DIFFICULTY_KEYS).default('seedling'),
  count: z.number().int().min(1).max(MAX_ACTIVITY_COUNT).default(DEFAULT_ACTIVITY_COUNT),
  /** 这台设备最近几轮出过的词，尽量不再出 */
  exclude: z.array(z.number().int().positive()).max(400).default([]),
})

export const AnswerInput = z.object({
  qIndex: z.number().int().min(0).max(14),
  choice: z.number().int().min(0).max(3),
})
