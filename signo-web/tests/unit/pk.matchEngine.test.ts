import { describe, it, expect } from 'vitest'
import {
  applyAction,
  createMatchCore,
  determineWinner,
  matchDeadline,
  type Action,
  type MatchCore,
} from '@/lib/pk/matchEngine'
import { COUNTDOWN_MS, MATCH_MAX_MS, TOTAL_QUESTIONS, WRONG_LOCK_MS, type PkQuestionInternal } from '@/lib/pk/types'

/** 应用一个动作并取回新状态；动作被拒绝时让用例直接失败。 */
function step(state: MatchCore, action: Action): MatchCore {
  const result = applyAction(state, action)
  if (!result.ok) throw new Error(`action rejected: ${result.error}`)
  return result.state
}

function fakeQuestions(n = TOTAL_QUESTIONS): PkQuestionInternal[] {
  return Array.from({ length: n }).map((_, i) => ({
    signId: 1000 + i,
    choices: ['A', 'B', 'C', 'D'],
    answerIndex: i % 4,
    correctMeaning: ['A', 'B', 'C', 'D'][i % 4],
  }))
}

const T0 = 1_000_000_000_000
const START = T0 + COUNTDOWN_MS
const make = () => createMatchCore({ matchId: 'm1', theme: '常用语', aId: 'a', bId: 'b', questions: fakeQuestions(), now: T0 })
const started = () => step(make(), { type: 'countdown-end', now: START })
const answer = (userId: string, qIndex: number, choice: number, now: number): Action => ({ type: 'answer', userId, qIndex, choice, now })

describe('race engine: start', () => {
  it('starts in countdown with both players at zero', () => {
    const s = make()
    expect(s.phase).toBe('countdown')
    expect(s.scores).toEqual({ a: 0, b: 0 })
  })

  it('rejects answers before the countdown ends', () => {
    expect(applyAction(make(), answer('a', 0, 0, T0 + 100))).toEqual({ ok: false, error: 'phase-mismatch' })
  })

  it('moves both players into play at the same moment', () => {
    const s = started()
    expect(s.phase).toBe('in-progress')
    expect(s.playStartedAt).toBe(START)
  })

  it('rejects players who are not in the match', () => {
    expect(applyAction(started(), answer('stranger', 0, 0, START + 10))).toEqual({ ok: false, error: 'unknown-user' })
  })
})

describe('race engine: answering', () => {
  it('a right answer advances only the player who gave it', () => {
    const r = applyAction(started(), answer('a', 0, 0, START + 500))
    if (!r.ok) throw new Error(r.error)
    expect(r.isCorrect).toBe(true)
    expect(r.state.scores).toEqual({ a: 1, b: 0 })
    expect(r.ended).toBe(false)
  })

  it('players work through the questions independently', () => {
    let s = started()
    s = step(s, answer('a', 0, 0, START + 500))
    s = step(s, answer('a', 1, 1, START + 900))
    s = step(s, answer('b', 0, 0, START + 1000))
    expect(s.scores).toEqual({ a: 2, b: 1 })
    // 乙还在第 2 题，不能替甲的题号作答
    expect(applyAction(s, answer('b', 2, 2, START + 1100))).toEqual({ ok: false, error: 'wrong-qindex' })
  })

  it('a wrong answer keeps the player on the question, voids that choice and locks them out', () => {
    const r = applyAction(started(), answer('a', 0, 2, START + 500))
    if (!r.ok) throw new Error(r.error)
    expect(r.isCorrect).toBe(false)
    expect(r.state.scores.a).toBe(0)
    expect(r.state.wrongChoices.a).toEqual([2])
    expect(r.state.lockedUntil.a).toBe(START + 500 + WRONG_LOCK_MS)
    expect(r.state.mistakes.a).toBe(1)
    // 罚停期间不能作答，对手不受影响
    expect(applyAction(r.state, answer('a', 0, 0, START + 600))).toEqual({ ok: false, error: 'locked' })
    expect(applyAction(r.state, answer('b', 0, 0, START + 600)).ok).toBe(true)
  })

  it('after the lock the voided choice stays voided and the right one goes through', () => {
    let s = step(started(), answer('a', 0, 2, START + 500))
    const after = START + 500 + WRONG_LOCK_MS
    expect(applyAction(s, answer('a', 0, 2, after))).toEqual({ ok: false, error: 'already-tried' })
    s = step(s, answer('a', 0, 0, after))
    expect(s.scores.a).toBe(1)
    expect(s.wrongChoices.a).toEqual([])
  })
})

describe('race engine: finishing', () => {
  function runTo(s: MatchCore, userId: string, count: number, from: number): MatchCore {
    for (let i = s.scores[userId]; i < count; i++) s = step(s, answer(userId, i, i % 4, from + i * 100))
    return s
  }

  it('the first player to clear every question ends the match and wins', () => {
    let s = runTo(started(), 'b', 6, START)
    s = runTo(s, 'a', TOTAL_QUESTIONS - 1, START + 5000)
    const last = applyAction(s, answer('a', TOTAL_QUESTIONS - 1, (TOTAL_QUESTIONS - 1) % 4, START + 9000))
    if (!last.ok) throw new Error(last.error)
    expect(last.ended).toBe(true)
    expect(last.state.phase).toBe('finished')
    expect(last.state.endReason).toBe('finished')
    expect(last.state.scores).toEqual({ a: TOTAL_QUESTIONS, b: 6 })
    expect(determineWinner(last.state)).toBe('a')
    // 收局之后谁也不能再答
    expect(applyAction(last.state, answer('b', 6, 2, START + 9100))).toEqual({ ok: false, error: 'phase-mismatch' })
  })

  it('quitting hands the win to the other player', () => {
    const s = step(runTo(started(), 'a', 3, START), { type: 'quit', userId: 'a', now: START + 2000 })
    expect(s.endReason).toBe('quit-a')
    expect(determineWinner(s)).toBe('b')
  })

  it('when time runs out the player who is further along wins', () => {
    const s = step(runTo(started(), 'b', 4, START), { type: 'timeout', now: START + MATCH_MAX_MS })
    expect(s.endReason).toBe('timeout')
    expect(determineWinner(s)).toBe('b')
  })

  it('equal progress at the time limit is a draw', () => {
    let s = runTo(started(), 'a', 2, START)
    s = runTo(s, 'b', 2, START)
    expect(determineWinner(step(s, { type: 'timeout', now: START + MATCH_MAX_MS }))).toBeNull()
  })

  it('an answer that arrives after the time limit ends the match instead of counting', () => {
    const s = started()
    expect(matchDeadline(s)).toBe(START + MATCH_MAX_MS)
    const late = applyAction(s, answer('a', 0, 0, START + MATCH_MAX_MS + 1))
    if (!late.ok) throw new Error(late.error)
    expect(late.state.endReason).toBe('timeout')
    expect(late.state.scores.a).toBe(0)
  })
})
