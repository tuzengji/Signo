/** PK domain shared types. Pure TS — no React, no Prisma here. */

export type PkTheme = '综合日常' | '常用语' | '数字' | '身体'
export const PK_THEMES: PkTheme[] = ['综合日常', '常用语', '数字', '身体']

/** 联机对战只有一种玩法：两人同时开始做同一组题，先答完的人获胜。 */
export const PK_MODE = 'race'

/** Hidden from clients during the match. */
export type PkQuestionInternal = {
  signId: number
  choices: string[]
  answerIndex: number
  correctMeaning: string
}

/** Shape sent to the client (no answer). */
export type PkQuestionPublic = {
  signId: number
  choices: string[]
  videoUrl?: string
}

export type MatchPhase = 'countdown' | 'in-progress' | 'finished'

/** 每个人已经答对的题数，也就是各自的进度。 */
export type PkPlayerScores = Record<string, number>

export const TOTAL_QUESTIONS = 15
/** 开局前的倒计时。留够两边从房间跳到对局页的时间。 */
export const COUNTDOWN_MS = 4000
/** 答错后要停这么久才能再选，免得靠乱点抢时间。 */
export const WRONG_LOCK_MS = 3000
/** 一局最长时间。到点还没人答完，进度多的人获胜。 */
export const MATCH_MAX_MS = 5 * 60_000
