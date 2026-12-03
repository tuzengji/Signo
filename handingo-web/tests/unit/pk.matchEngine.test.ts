import { describe, it, expect } from 'vitest'
import {
  applyAction,
  createMatchCore,
  determineWinner,
  matchDeadline,
  scoreAnswer,
  speedBonus,
  type Action,
  type MatchCore,
} from '@/lib/pk/matchEngine'
import {
  CORRECT_POINTS, COUNTDOWN_MS, FINISH_GRACE_MS, MATCH_MAX_MS, SPEED_BONUS_MAX, TOTAL_QUESTIONS, WRONG_POINTS,
  type PkQuestionInternal,
} from '@/lib/pk/types'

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
const right = (i: number) => i % 4
const wrong = (i: number) => (i + 1) % 4

/** 让一位玩家从当前题号一路答到 count 题，每题间隔 gap 毫秒，全部答对。返回新状态和最后一次作答的时间。 */
function runTo(s: MatchCore, userId: string, count: number, from: number, gap = 10_000): [MatchCore, number] {
  let at = from
  for (let i = s.answered[userId]; i < count; i++) { at += gap; s = step(s, answer(userId, i, right(i), at)) }
  return [s, at]
}

describe('scoring', () => {
  it('speed bonus is full within the first second and drops a point per second', () => {
    expect(speedBonus(0)).toBe(SPEED_BONUS_MAX)
    expect(speedBonus(999)).toBe(SPEED_BONUS_MAX)
    expect(speedBonus(1000)).toBe(SPEED_BONUS_MAX - 1)
    expect(speedBonus(SPEED_BONUS_MAX * 1000 - 1)).toBe(1)
    expect(speedBonus(SPEED_BONUS_MAX * 1000)).toBe(0)
    expect(speedBonus(60_000)).toBe(0)
  })

  it('a right answer earns the base points plus the speed bonus; a wrong one loses points however fast', () => {
    expect(scoreAnswer(true, 500)).toBe(CORRECT_POINTS + SPEED_BONUS_MAX)
    expect(scoreAnswer(true, 2500)).toBe(CORRECT_POINTS + SPEED_BONUS_MAX - 2)
    expect(scoreAnswer(true, 30_000)).toBe(CORRECT_POINTS)
    expect(scoreAnswer(false, 100)).toBe(-WRONG_POINTS)
  })

  it('video questions are not timed: a right answer always earns the full bonus', () => {
    expect(scoreAnswer(true, 0, false)).toBe(CORRECT_POINTS + SPEED_BONUS_MAX)
    expect(scoreAnswer(true, 45_000, false)).toBe(CORRECT_POINTS + SPEED_BONUS_MAX)
    expect(scoreAnswer(false, 45_000, false)).toBe(-WRONG_POINTS)
  })
})

describe('race engine: start', () => {
  it('starts in countdown with both players at zero', () => {
    const s = make()
    expect(s.phase).toBe('countdown')
    expect(s.scores).toEqual({ a: 0, b: 0 })
    expect(s.answered).toEqual({ a: 0, b: 0 })
  })

  it('rejects answers before the countdown ends', () => {
    expect(applyAction(make(), answer('a', 0, 0, T0 + 100))).toEqual({ ok: false, error: 'phase-mismatch' })
  })

  it('starts both players, and both question clocks, at the same moment', () => {
    const s = started()
    expect(s.phase).toBe('in-progress')
    expect(s.questionStartedAt).toEqual({ a: START, b: START })
  })

  it('rejects players who are not in the match', () => {
    expect(applyAction(started(), answer('stranger', 0, 0, START + 10))).toEqual({ ok: false, error: 'unknown-user' })
  })
})

describe('race engine: answering', () => {
  it('every question is answered once and moves only that player on, right or wrong', () => {
    let s = started()
    const first = applyAction(s, answer('a', 0, right(0), START + 500))
    if (!first.ok) throw new Error(first.error)
    expect(first.isCorrect).toBe(true)
    expect(first.delta).toBe(CORRECT_POINTS + SPEED_BONUS_MAX)
    s = first.state
    const second = applyAction(s, answer('a', 1, wrong(1), START + 900))
    if (!second.ok) throw new Error(second.error)
    expect(second.isCorrect).toBe(false)
    expect(second.delta).toBe(-WRONG_POINTS)
    s = second.state
    expect(s.answered).toEqual({ a: 2, b: 0 })
    expect(s.correct).toEqual({ a: 1, b: 0 })
    expect(s.scores).toEqual({ a: CORRECT_POINTS + SPEED_BONUS_MAX - WRONG_POINTS, b: 0 })
    // 不能回头重答，也不能跳题
    expect(applyAction(s, answer('a', 1, right(1), START + 1000))).toEqual({ ok: false, error: 'wrong-qindex' })
    expect(applyAction(s, answer('b', 2, right(2), START + 1000))).toEqual({ ok: false, error: 'wrong-qindex' })
  })

  it('scores can go below zero', () => {
    const s = step(started(), answer('a', 0, wrong(0), START + 300))
    expect(s.scores.a).toBe(-WRONG_POINTS)
  })

  it('a question that comes with a video does not lose points over time, and the next one is timed again', () => {
    const questions = fakeQuestions()
    questions[0] = { ...questions[0], hasVideo: true }
    let s = step(createMatchCore({ matchId: 'm2', theme: '常用语', aId: 'a', bId: 'b', questions, now: T0 }), { type: 'countdown-end', now: START })
    s = step(s, answer('a', 0, right(0), START + 20_000))             // 看了 20 秒视频才答
    expect(s.scores.a).toBe(CORRECT_POINTS + SPEED_BONUS_MAX)
    s = step(s, answer('a', 1, right(1), START + 20_000 + 3200))      // 下一题没有视频，照常计时
    expect(s.scores.a).toBe(2 * CORRECT_POINTS + SPEED_BONUS_MAX + SPEED_BONUS_MAX - 3)
    s = step(s, answer('b', 0, wrong(0), START + 500))                // 视频题答错照样扣分
    expect(s.scores.b).toBe(-WRONG_POINTS)
  })

  it('the speed bonus is measured per player from when their own question appeared', () => {
    let s = started()
    s = step(s, answer('a', 0, right(0), START + 2500))            // 甲第 1 题用了 2.5 秒
    s = step(s, answer('a', 1, right(1), START + 2500 + 400))      // 甲第 2 题只用了 0.4 秒
    s = step(s, answer('b', 0, right(0), START + 9000))            // 乙第 1 题用了 9 秒，没有速度分
    expect(s.scores.a).toBe(CORRECT_POINTS + SPEED_BONUS_MAX - 2 + CORRECT_POINTS + SPEED_BONUS_MAX)
    expect(s.scores.b).toBe(CORRECT_POINTS)
  })
})

describe('race engine: finishing', () => {
  it('ends when both players have answered everything; the higher score wins even if that player finished later', () => {
    let s = started()
    let at: number
    // 甲很快答完，但错了一半
    for (let i = 0; i < TOTAL_QUESTIONS; i++) s = step(s, answer('a', i, i % 2 ? right(i) : wrong(i), START + (i + 1) * 500))
    expect(s.phase).toBe('in-progress')
    expect(s.graceDeadline).toBe(START + TOTAL_QUESTIONS * 500 + FINISH_GRACE_MS)
    // 甲答完了，不能再答
    expect(applyAction(s, answer('a', TOTAL_QUESTIONS, 0, START + 9000))).toEqual({ ok: false, error: 'wrong-qindex' })
    // 乙慢一些，全部答对
    ;[s, at] = runTo(s, 'b', TOTAL_QUESTIONS - 1, START, 3000)
    const last = applyAction(s, answer('b', TOTAL_QUESTIONS - 1, right(TOTAL_QUESTIONS - 1), at + 3000))
    if (!last.ok) throw new Error(last.error)
    expect(last.ended).toBe(true)
    expect(last.state.endReason).toBe('finished')
    expect(last.state.scores.b).toBeGreaterThan(last.state.scores.a)
    expect(determineWinner(last.state)).toBe('b')
    expect(applyAction(last.state, answer('b', 0, 0, at + 4000))).toEqual({ ok: false, error: 'phase-mismatch' })
  })

  it('once one player is done the other has a limited time left', () => {
    const [s, at] = runTo(started(), 'a', TOTAL_QUESTIONS, START, 1000)
    expect(matchDeadline(s)).toBe(at + FINISH_GRACE_MS)
    // 截止前还能答
    expect(applyAction(s, answer('b', 0, right(0), at + FINISH_GRACE_MS - 1)).ok).toBe(true)
    // 截止后到的答案不计分，直接收局
    const late = applyAction(s, answer('b', 0, right(0), at + FINISH_GRACE_MS))
    if (!late.ok) throw new Error(late.error)
    expect(late.state.endReason).toBe('timeout')
    expect(late.state.scores.b).toBe(0)
    expect(determineWinner(late.state)).toBe('a')
  })

  it('the overall time limit applies when nobody finishes', () => {
    const s = started()
    expect(matchDeadline(s)).toBe(START + MATCH_MAX_MS)
    const [played] = runTo(s, 'b', 4, START, 1000)
    const ended = step(played, { type: 'timeout', now: START + MATCH_MAX_MS })
    expect(ended.endReason).toBe('timeout')
    expect(determineWinner(ended)).toBe('b')
  })

  it('equal scores are a draw', () => {
    let s = started()
    s = step(s, answer('a', 0, right(0), START + 20_000))
    s = step(s, answer('b', 0, right(0), START + 30_000))
    expect(determineWinner(step(s, { type: 'timeout', now: START + MATCH_MAX_MS }))).toBeNull()
  })

  it('quitting hands the win to the other player whatever the score', () => {
    const [played] = runTo(started(), 'a', 3, START, 1000)
    const s = step(played, { type: 'quit', userId: 'a', now: START + 5000 })
    expect(s.endReason).toBe('quit-a')
    expect(determineWinner(s)).toBe('b')
  })
})
