/** PK domain shared types. Pure TS — no React, no Prisma here. */

export type PkTheme = '综合日常' | '常用语' | '数字' | '身体'
export const PK_THEMES: PkTheme[] = ['综合日常', '常用语', '数字', '身体']

/** 联机对战只有一种玩法：两人同时开始做同一组题，各做各的，最后比分数。 */
export const PK_MODE = 'race'

/** Hidden from clients during the match. */
export type PkQuestionInternal = {
  signId: number
  choices: string[]
  answerIndex: number
  correctMeaning: string
  /** 这道题配了手语演示视频。看视频要时间，所以视频题不随时间减分 */
  hasVideo?: boolean
}

/** Shape sent to the client (no answer). */
export type PkQuestionPublic = {
  signId: number
  choices: string[]
  videoUrl?: string
  /** 视频题：答对固定拿满速度分，不随时间减少 */
  untimed?: boolean
}

export type MatchPhase = 'countdown' | 'in-progress' | 'finished'

/** 每个人的得分。 */
export type PkPlayerScores = Record<string, number>

export const TOTAL_QUESTIONS = 15
/** 开局前的倒计时。留够两边从房间跳到对局页的时间。 */
export const COUNTDOWN_MS = 4000
/** 计分：答对加分，答错扣分；答对得越快，速度加分越多。 */
export const CORRECT_POINTS = 10
export const WRONG_POINTS = 5
/** 速度加分的上限。题目出现后每过 1 秒少 1 分，扣完为止。配了视频的题不减，答对固定拿满。 */
export const SPEED_BONUS_MAX = 5
/** 一局最长时间。到点没答的题不计分。 */
export const MATCH_MAX_MS = 5 * 60_000
/** 一方答完后，另一方最多还能答这么久，免得先答完的人久等。 */
export const FINISH_GRACE_MS = 60_000
