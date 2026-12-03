import {
  applyAction,
  determineWinner,
  matchDeadline,
  type Action,
  type ApplyResult,
  type MatchCore,
} from './matchEngine'
import { getSignVideoUrl } from '@/lib/signDb/video'
import { COUNTDOWN_MS, TOTAL_QUESTIONS, type PkPlayerScores, type PkQuestionPublic } from './types'

/** 发给某一位玩家的对局状态。两人各做各的题，所以每个人看到的题目、罚停时间都是自己的。 */
export type MatchState = {
  type: 'state'
  /** 状态的版本号，越大越新。答题应答和推送走两条连接，浏览器靠它丢掉晚到的旧状态 */
  seq: number
  phase: MatchCore['phase']
  total: number
  scores: PkPlayerScores
  /** 两人各答了几题 */
  answered: Record<string, number>
  /** 自己当前的题号；答完了就等于 total */
  questionIndex: number
  /** 自己当前的题；自己已经答完时为 null */
  currentQuestion: PkQuestionPublic | null
  /** 自己下一题的图，浏览器可以提前取好，翻题时不占答题时间 */
  preloadSignId: number | null
  /** 有人先答完后，离收局还剩多少毫秒；没有人答完时为 null */
  graceRemainingMs: number | null
  countdownRemainingMs: number
  endReason?: MatchCore['endReason']
  winnerId?: string | null
}

export type MatchEvent = MatchState

type Subscriber = { userId: string; send: (e: MatchEvent) => void }

type Slot = {
  core: MatchCore
  seq: number
  subscribers: Set<Subscriber>
  countdownTimer: NodeJS.Timeout | null
  deadlineTimer: NodeJS.Timeout | null
  onFinished: ((core: MatchCore) => void | Promise<void>) | null
  settlement: Promise<void> | null
  cleanupTimer: NodeJS.Timeout | null
}

const shared = globalThis as unknown as { handingoMatches?: Map<string, Slot> }
const STORE = shared.handingoMatches ??= new Map<string, Slot>()

export function snapshot(core: MatchCore, userId: string, seq: number): MatchState {
  const at = core.answered[userId] ?? 0
  const playing = core.phase === 'in-progress'
  const q = playing ? core.questions[at] : undefined
  const videoUrl = q ? getSignVideoUrl(q.signId) : undefined
  return {
    type: 'state',
    seq,
    phase: core.phase,
    total: TOTAL_QUESTIONS,
    scores: { ...core.scores },
    answered: { ...core.answered },
    questionIndex: at,
    currentQuestion: q ? { signId: q.signId, choices: q.choices, ...(videoUrl ? { videoUrl } : {}), ...(q.hasVideo ? { untimed: true } : {}) } : null,
    // 倒计时的时候先把第 1 题的图取好
    preloadSignId: core.phase === 'countdown' ? core.questions[0]?.signId ?? null : playing ? core.questions[at + 1]?.signId ?? null : null,
    graceRemainingMs: playing && core.graceDeadline !== undefined ? Math.max(0, core.graceDeadline - Date.now()) : null,
    countdownRemainingMs: core.phase === 'countdown' ? Math.max(0, core.startedAt + COUNTDOWN_MS - Date.now()) : 0,
    endReason: core.endReason,
    winnerId: core.phase === 'finished' ? determineWinner(core) : null,
  }
}

function broadcastState(slot: Slot) {
  for (const s of slot.subscribers) {
    try { s.send(snapshot(slot.core, s.userId, slot.seq)) } catch {}
  }
}

function clearAllTimers(slot: Slot) {
  if (slot.countdownTimer) { clearTimeout(slot.countdownTimer); slot.countdownTimer = null }
  if (slot.deadlineTimer) { clearTimeout(slot.deadlineTimer); slot.deadlineTimer = null }
  if (slot.cleanupTimer) { clearTimeout(slot.cleanupTimer); slot.cleanupTimer = null }
}

function runAction(slot: Slot, action: Action): ApplyResult {
  const before = slot.core
  const result = applyAction(slot.core, action)
  if (!result.ok) return result
  slot.core = result.state
  slot.seq += 1

  // 开局时按总时限定一个收局的钟；有人先答完后，钟拨到留给另一方的截止时间
  if (slot.core.phase === 'in-progress' && (before.phase === 'countdown' || before.graceDeadline !== slot.core.graceDeadline)) {
    if (slot.deadlineTimer) clearTimeout(slot.deadlineTimer)
    slot.deadlineTimer = setTimeout(() => {
      runAction(slot, { type: 'timeout', now: Date.now() })
    }, Math.max(0, matchDeadline(slot.core) - Date.now()))
    slot.deadlineTimer.unref?.()
  }

  if (slot.core.phase === 'finished') {
    clearAllTimers(slot)
    slot.settlement = Promise.resolve().then(() => slot.onFinished?.(slot.core))
    void slot.settlement.catch(() => {}) // 结算失败由结算方自己记日志
    slot.cleanupTimer = setTimeout(() => disposeMatch(slot.core.matchId), 10 * 60_000)
    slot.cleanupTimer.unref?.()
  }
  broadcastState(slot)
  return result
}

export function spawnMatch(
  core: MatchCore,
  onFinished?: (core: MatchCore) => void | Promise<void>,
) {
  if (STORE.has(core.matchId)) return
  const slot: Slot = {
    core,
    seq: 0,
    subscribers: new Set(),
    countdownTimer: null,
    deadlineTimer: null,
    onFinished: onFinished ?? null,
    settlement: null,
    cleanupTimer: null,
  }
  STORE.set(core.matchId, slot)

  // 倒计时结束，两人同时开始。倒计时的数字由浏览器按剩余时间自己走
  slot.countdownTimer = setTimeout(() => {
    runAction(slot, { type: 'countdown-end', now: Date.now() })
  }, COUNTDOWN_MS)
}

export function getMatch(matchId: string): MatchCore | null {
  return STORE.get(matchId)?.core ?? null
}

/** 某位玩家眼里的当前状态；对局已经不在内存里时返回 null。 */
export function viewFor(matchId: string, userId: string): MatchState | null {
  const slot = STORE.get(matchId)
  return slot ? snapshot(slot.core, userId, slot.seq) : null
}

export async function waitForSettlement(matchId: string) {
  await STORE.get(matchId)?.settlement
}

export function subscribe(matchId: string, userId: string, send: (e: MatchEvent) => void): () => void {
  const slot = STORE.get(matchId)
  if (!slot) return () => {}
  const subscriber = { userId, send }
  slot.subscribers.add(subscriber)
  send(snapshot(slot.core, userId, slot.seq))
  return () => { slot.subscribers.delete(subscriber) }
}

export function submitAnswer(
  matchId: string,
  userId: string,
  qIndex: number,
  choice: number,
): ApplyResult | { ok: false; error: 'no-match' } {
  const slot = STORE.get(matchId)
  if (!slot) return { ok: false, error: 'no-match' }
  return runAction(slot, { type: 'answer', userId, qIndex, choice, now: Date.now() })
}

export function submitQuit(
  matchId: string,
  userId: string,
): ApplyResult | { ok: false; error: 'no-match' } {
  const slot = STORE.get(matchId)
  if (!slot) return { ok: false, error: 'no-match' }
  return runAction(slot, { type: 'quit', userId, now: Date.now() })
}

export function disposeMatch(matchId: string) {
  const slot = STORE.get(matchId)
  if (!slot) return
  clearAllTimers(slot)
  STORE.delete(matchId)
}

/** Tests only. */
export function __resetStore() {
  for (const id of [...STORE.keys()]) disposeMatch(id)
}
