import {
  COUNTDOWN_MS,
  MATCH_MAX_MS,
  TOTAL_QUESTIONS,
  WRONG_LOCK_MS,
  type MatchPhase,
  type PkPlayerScores,
  type PkQuestionInternal,
} from './types'

/** 一局对战的纯状态。计时器和订阅者放在 matchStore 里。
 *
 *  玩法：两人拿到同一组题，倒计时结束后同时开始，各做各的。答对才进下一题；
 *  答错的选项作废，并且要停 WRONG_LOCK_MS 才能再选。先答完全部题目的人获胜。 */
export type MatchCore = {
  matchId: string
  theme: string
  aId: string
  bId: string
  questions: PkQuestionInternal[]
  phase: MatchPhase
  /** 各自答对的题数，同时也是各自当前的题号 */
  scores: PkPlayerScores
  /** 各自在当前这道题上已经选错的选项 */
  wrongChoices: Record<string, number[]>
  /** 各自被罚停到什么时候（毫秒时间戳） */
  lockedUntil: Record<string, number>
  /** 各自累计答错的次数 */
  mistakes: Record<string, number>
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
  return {
    matchId: args.matchId,
    theme: args.theme,
    aId: args.aId,
    bId: args.bId,
    questions: args.questions,
    phase: 'countdown',
    scores: { [args.aId]: 0, [args.bId]: 0 },
    wrongChoices: { [args.aId]: [], [args.bId]: [] },
    lockedUntil: { [args.aId]: 0, [args.bId]: 0 },
    mistakes: { [args.aId]: 0, [args.bId]: 0 },
    startedAt: args.now,
    roomCode: args.roomCode,
  }
}

export type Action =
  | { type: 'countdown-end'; now: number }
  | { type: 'answer'; userId: string; qIndex: number; choice: number; now: number }
  | { type: 'timeout'; now: number }
  | { type: 'quit'; userId: string; now: number }

export type ApplyResult =
  | { ok: true; state: MatchCore; ended: boolean; isCorrect?: boolean }
  | { ok: false; error: 'phase-mismatch' | 'wrong-qindex' | 'locked' | 'already-tried' | 'unknown-user' }

export function matchDeadline(state: MatchCore): number {
  return (state.playStartedAt ?? state.startedAt + COUNTDOWN_MS) + MATCH_MAX_MS
}

export function applyAction(state: MatchCore, action: Action): ApplyResult {
  if (state.phase === 'finished') return { ok: false, error: 'phase-mismatch' }
  if ((action.type === 'answer' || action.type === 'quit') && action.userId !== state.aId && action.userId !== state.bId) {
    return { ok: false, error: 'unknown-user' }
  }

  if (action.type === 'countdown-end') {
    if (state.phase !== 'countdown') return { ok: false, error: 'phase-mismatch' }
    return { ok: true, state: { ...state, phase: 'in-progress', playStartedAt: action.now }, ended: false }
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
  const at = state.scores[userId] ?? 0
  if (qIndex !== at) return { ok: false, error: 'wrong-qindex' }
  if (now < (state.lockedUntil[userId] ?? 0)) return { ok: false, error: 'locked' }
  if (state.wrongChoices[userId]?.includes(choice)) return { ok: false, error: 'already-tried' }

  if (choice !== state.questions[at].answerIndex) {
    return {
      ok: true,
      ended: false,
      isCorrect: false,
      state: {
        ...state,
        wrongChoices: { ...state.wrongChoices, [userId]: [...(state.wrongChoices[userId] ?? []), choice] },
        lockedUntil: { ...state.lockedUntil, [userId]: now + WRONG_LOCK_MS },
        mistakes: { ...state.mistakes, [userId]: (state.mistakes[userId] ?? 0) + 1 },
      },
    }
  }

  const done = at + 1 >= TOTAL_QUESTIONS
  return {
    ok: true,
    ended: done,
    isCorrect: true,
    state: {
      ...state,
      scores: { ...state.scores, [userId]: at + 1 },
      wrongChoices: { ...state.wrongChoices, [userId]: [] },
      ...(done ? { phase: 'finished' as const, endReason: 'finished' as const } : {}),
    },
  }
}

/** 弃权的人输；否则进度多的人赢；进度一样（只会出现在超时）算平局。 */
export function determineWinner(state: MatchCore): string | null {
  if (state.endReason === 'quit-a') return state.bId
  if (state.endReason === 'quit-b') return state.aId
  const a = state.scores[state.aId] ?? 0
  const b = state.scores[state.bId] ?? 0
  if (a > b) return state.aId
  if (b > a) return state.bId
  return null
}
