import { z } from 'zod'
import { PK_DIFFICULTY_KEYS } from './difficulty'
import { ACTIVITY_LIMITS, DEFAULT_ACTIVITY_COUNT, MAX_ACTIVITY_COUNT } from './activityConfig'

const TimedSec = z.union([z.literal(30), z.literal(60), z.literal(90)])

export const ModeConfigSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('casual') }),
  z.object({ mode: z.literal('timed'), totalSec: TimedSec }),
  z.object({ mode: z.literal('hell') }),
])

export const InviteInput = z.object({
  friendCode: z.string().min(1),
  theme: z.enum(['综合日常', '常用语', '数字', '身体']),
  difficulty: z.enum(PK_DIFFICULTY_KEYS).default('seedling'),
  mode: z.enum(['casual', 'timed', 'hell']),
  modeConfig: ModeConfigSchema,
})
export type InviteInput = z.infer<typeof InviteInput>

export const ActivityInput = z.object({
  difficulty: z.enum(PK_DIFFICULTY_KEYS).default('seedling'),
  count: z.number().int().min(1).max(MAX_ACTIVITY_COUNT).default(DEFAULT_ACTIVITY_COUNT),
}).refine(input => input.count <= ACTIVITY_LIMITS[input.difficulty], { path: ['count'], message: '题数超过该难度的词库数量' })

export const RespondInviteInput = z.object({
  inviteId: z.string().min(1),
  accept: z.boolean(),
})

export const AnswerInput = z.object({
  qIndex: z.number().int().min(0).max(14),
  choice: z.number().int().min(0).max(3),
})
