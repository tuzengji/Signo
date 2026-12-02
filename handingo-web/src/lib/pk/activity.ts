import { z } from 'zod'
import { PK_DIFFICULTY_KEYS } from './difficulty'
import { ACTIVITY_LIMITS, MAX_ACTIVITY_COUNT } from './activityConfig'

export const ActivityRound = z.object({
  difficulty: z.enum(PK_DIFFICULTY_KEYS),
  style: z.enum(['together', 'relay']),
  names: z.tuple([z.string().trim().min(1).max(12), z.string().trim().min(1).max(12)]),
  index: z.number().int().min(0),
  answers: z.array(z.number().int().min(0).max(3).nullable()),
  finished: z.boolean(),
  questions: z.array(z.object({
    signId: z.number().int().positive(), choices: z.array(z.string().min(1)).length(4),
    videoUrl: z.string().regex(/^\/api\/signs\/video\/[1-9]\d*(?:\?v=original)?$/).optional(),
    answerIndex: z.number().int().min(0).max(3), correctMeaning: z.string().min(1), explanation: z.string(),
  })).min(1).max(MAX_ACTIVITY_COUNT),
}).refine((round) => round.questions.length <= ACTIVITY_LIMITS[round.difficulty] && round.index < round.questions.length &&
  [round.index, round.index + 1].includes(round.answers.length) &&
  (!round.finished || round.answers.length === round.questions.length && round.index === round.questions.length - 1))
export type ActivityRound = z.infer<typeof ActivityRound>

export function answerActivity(round: ActivityRound, choice: number | null): ActivityRound {
  if (round.finished || round.answers.length !== round.index || choice !== null && (!Number.isInteger(choice) || choice < 0 || choice > 3)) return round
  return { ...round, answers: [...round.answers, choice] }
}

export function nextActivityQuestion(round: ActivityRound): ActivityRound {
  if (round.finished || round.answers.length !== round.index + 1) return round
  return round.index === round.questions.length - 1 ? { ...round, finished: true } : { ...round, index: round.index + 1 }
}

export function activityScores(round: ActivityRound): [number, number] {
  const scores: [number, number] = [0,0]
  round.answers.forEach((answer, index) => { if (answer === round.questions[index].answerIndex) scores[round.style === 'relay' ? index % 2 : 0]++ })
  return scores
}
