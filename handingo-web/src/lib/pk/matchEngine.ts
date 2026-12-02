import {
  CORRECT_POINTS,
  COUNTDOWN_MS,
  FINISH_GRACE_MS,
  MATCH_MAX_MS,
  SPEED_BONUS_MAX,
  TOTAL_QUESTIONS,
  WRONG_POINTS,
  type MatchPhase,
  type PkPlayerScores,
  type PkQuestionInternal,
} from './types'

/** 一局对战的纯状态。计时器和订阅者放在 matchStore 里。
 *
 *  玩法：两人拿到同一组题，倒计时结束后同时开始，各做各的，每题只答一次。
 *  答对加 CORRECT_POINTS 分，答得越快再加越多的速度分（视频题不随时间减分）；答错扣 WRONG_POINTS 分。
 *  两人都答完（或者时间到）后比总分。 */
export type MatchCore = {
  matchId: string
  theme: string
  aId: string
  bId: string
  questions: PkQuestionInternal[]
  phase: MatchPhase
  /** 各自的得分，可以是负数 */
  scores: PkPlayerScores
  /** 各自已经答了几题，同时也是各自当前的题号 */
  answered: Record<string, number>
  /** 各自答对了几题 */
  correct: Record<string, number>
  /** 各自当前这道题是什么时候出现的（毫秒时间戳），用来算速度分 */
  questionStartedAt: Record<string, number>
  /** 有人先答完时，另一方的截止时间 */
  graceDeadline?: number
  endReason?: 'finished' | 'quit-a' | 'quit-b' | 'timeout'
  startedAt: number // 建局（开始倒计时）的时间
  playStartedAt?: number
  /** 这一局是从哪个房间开出来的 */
  roomCode?: string
}

export function createMatchCore(args: {
  matchId: string
  theme: string
  aId: string
  bId: string
  questions: PkQuestionInternal[]
  now: number
  roomCode?: string
}): MatchCore {
  const both = <T,>(value: T) => ({ [args.aId]: value, [args.bId]: value })
  return {
    matchId: args.matchId,
    theme: args.theme,
    aId: args.aId,
    bId: args.bId,
    questions: args.questions,
    phase: 'countdown',
    scores: both(0),
    answered: both(0),
    correct: both(0),
    questionStartedAt: both(args.now + COUNTDOWN_MS),
    startedAt: args.now,
    roomCode: args.roomCode,
  }
}

/** 速度分：题目出现后 1 秒内答对拿满，之后每过 1 秒少 1 分。 */
export function speedBonus(msSpent: number): number {
  return Math.max(0, SPEED_BONUS_MAX - Math.floor(Math.max(0, msSpent) / 1000))
}

/** 这一题的得分变化。用时由服务器自己量，不信浏览器报的。
 *  视频题（timed 为 false）要留出看视频的时间，答对固定拿满速度分，不随时间减少。 */
export function scoreAnswer(isCorrect: boolean, msSpent: number, timed = true): number {
  return isCorrect ? CORRECT_POINTS + (timed ? speedBonus(msSpent) : SPEED_BONUS_MAX) : -WRONG_POINTS
}

export type Action =
  | { type: 'countdown-end'; now: number }
  | { type: 'answer'; userId: string; qIndex: number; choice: number; now: number }
  | { type: 'timeout'; now: number }
  | { type: 'quit'; userId: string; now: number }

export type ApplyResult =
  | { ok: true; state: MatchCore; ended: boolean; isCorrect?: boolean; delta?: number }
  | { ok: false; error: 'phase-mismatch' | 'wrong-qindex' | 'unknown-user' }

/** 这一局最晚什么时候收局：总时限，或者有人先答完后留给另一方的时间，取早的那个。 */
export function matchDeadline(state: MatchCore): number {
  const total = (state.playStartedAt ?? state.startedAt + COUNTDOWN_MS) + MATCH_MAX_MS
  return Math.min(total, state.graceDeadline ?? Infinity)
}

export function applyAction(state: MatchCore, action: Action): ApplyResult {
  if (state.phase === 'finished') return { ok: false, error: 'phase-mismatch' }
  if ((action.type === 'answer' || action.type === 'quit') && action.userId !== state.aId && action.userId !== state.bId) {
    return { ok: false, error: 'unknown-user' }
  }

  if (action.type === 'countdown-end') {
    if (state.phase !== 'countdown') return { ok: false, error: 'phase-mismatch' }
    return {
      ok: true,
      ended: false,
      state: {
        ...state,
        phase: 'in-progress',
        playStartedAt: action.now,
        questionStartedAt: { [state.aId]: action.now, [state.bId]: action.now },
      },
    }
  }

  if (action.type === 'quit') {
    return { ok: true, state: { ...state, phase: 'finished', endReason: action.userId === state.aId ? 'quit-a' : 'quit-b' }, ended: true }
  }

  if (state.phase !== 'in-progress') return { ok: false, error: 'phase-mismatch' }

  // 就算计时器被繁忙的事件循环拖晚了，也按服务器时间收局
  if (action.type === 'timeout' || action.now >= matchDeadline(state)) {
    return { ok: true, state: { ...state, phase: 'finished', endReason: 'timeout' }, ended: true }
  }

  const { userId, qIndex, choice, now } = action
  const at = state.answered[userId] ?? 0
  if (at >= TOTAL_QUESTIONS || qIndex !== at) return { ok: false, error: 'wrong-qindex' }

  const question = state.questions[at]
  const isCorrect = choice === question.answerIndex
  const delta = scoreAnswer(isCorrect, now - (state.questionStartedAt[userId] ?? now), !question.hasVideo)
  const answered = { ...state.answered, [userId]: at + 1 }
  const everyoneDone = answered[state.aId] >= TOTAL_QUESTIONS && answered[state.bId] >= TOTAL_QUESTIONS
  const selfDone = answered[userId] >= TOTAL_QUESTIONS
  return {
    ok: true,
    ended: everyoneDone,
    isCorrect,
    delta,
    state: {
      ...state,
      answered,
      scores: { ...state.scores, [userId]: (state.scores[userId] ?? 0) + delta },
      correct: isCorrect ? { ...state.correct, [userId]: (state.correct[userId] ?? 0) + 1 } : state.correct,
      questionStartedAt: { ...state.questionStartedAt, [userId]: now },
      ...(everyoneDone ? { phase: 'finished' as const, endReason: 'finished' as const }
        : selfDone && state.graceDeadline === undefined ? { graceDeadline: now + FINISH_GRACE_MS } : {}),
    },
  }
}

/** 弃权的人输；否则分数高的人赢；分数一样算平局。 */
export function determineWinner(state: MatchCore): string | null {
  if (state.endReason === 'quit-a') return state.bId
  if (state.endReason === 'quit-b') return state.aId
  const a = state.scores[state.aId] ?? 0
  const b = state.scores[state.bId] ?? 0
  if (a > b) return state.aId
  if (b > a) return state.bId
  return null
}
