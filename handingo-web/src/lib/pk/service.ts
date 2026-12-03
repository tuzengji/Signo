import { prisma } from '@/lib/db'
import { transaction } from '@/lib/transaction'
import { logger } from '@/lib/logger'
import { buildPkQuestionSet } from './questionBank'
import { recentSigns, rememberSigns } from './recent'
import { getSignVideoUrl } from '@/lib/signDb/video'
import { createMatchCore } from './matchEngine'
import { spawnMatch, getMatch, viewFor, waitForSettlement } from './matchStore'
import { claimStart, releaseRoom, setRoomMatch } from './roomStore'
import { awardPkXp } from './awardXp'
import { PK_BANK, PK_MODE, TOTAL_QUESTIONS } from './types'
import { difficultyFromConfig, type PkDifficulty } from './difficulty'

function canonicalPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a]
}

function rand(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type StartResult =
  | { ok: true; matchId: string }
  | { ok: false; code: 'NOT_FOUND' | 'NOT_HOST' | 'NO_OPPONENT' | 'IN_MATCH' }

/** 房主点开始：出一组题，建一局，两边从同一刻开始倒计时。 */
export async function startRoomMatch(code: string, userId: string): Promise<StartResult> {
  const claim = claimStart(code, userId)
  if (!claim.ok) return claim
  const room = claim.room
  try {
    const seed = Date.now() ^ Math.floor(Math.random() * 0xffff)
    // 开局时就定下哪些是视频题，之后计分只认这个标记
    // 避开两个人最近几局见过的词
    const players = [room.host.id, room.guest.id]
    const questions = buildPkQuestionSet(rand(seed), TOTAL_QUESTIONS, room.difficulty, recentSigns(players))
      .map((question) => ({ ...question, hasVideo: Boolean(getSignVideoUrl(question.signId)) }))
    const [aId, bId] = canonicalPair(room.host.id, room.guest.id)
    const match = await transaction((db) => db.pkMatch.create({
      data: {
        theme: PK_BANK,
        mode: PK_MODE,
        modeConfig: JSON.stringify({ difficulty: room.difficulty, room: code }),
        aId, bId,
        questionsJson: JSON.stringify(questions),
      },
    }))
    rememberSigns(players, questions.map((question) => question.signId))
    spawnMatch(createMatchCore({ matchId: match.id, theme: PK_BANK, aId, bId, questions, now: Date.now(), roomCode: code }), async (core) => {
      setRoomMatch(code, null) // 房间留着，两人可以再来一局
      try { await awardPkXp(core) } catch (err) {
        logger.error({ err, matchId: core.matchId }, 'pk: reward settlement failed')
        throw err
      }
    })
    setRoomMatch(code, match.id)
    return { ok: true, matchId: match.id }
  } catch (err) {
    releaseRoom(code)
    throw err
  }
}

export async function getRecentMatches(userId: string, limit = 10) {
  const rows = await prisma.pkMatch.findMany({
    where: { OR: [{ aId: userId }, { bId: userId }], endedAt: { not: null } },
    orderBy: { endedAt: 'desc' },
    take: limit,
  })
  const otherIds = rows.map((r) => (r.aId === userId ? r.bId : r.aId))
  const others = await prisma.user.findMany({
    where: { id: { in: otherIds } },
    select: { id: true, nickname: true, friendCode: true, tier: true, avatarSeed: true },
  })
  const byId = new Map(others.map((o) => [o.id, o]))
  return rows.map((r): {
    id: string
    theme: string
    mode: string
    difficulty: PkDifficulty | undefined
    selfScore: number
    oppScore: number
    selfXp: number
    winnerId: string | null
    endedReason: string | null
    endedAt: Date | null
    opponent: { id: string; nickname: string; friendCode: string; tier: number; avatarSeed: string } | undefined
  } => {
    const isA = r.aId === userId
    return {
      id: r.id,
      theme: r.theme,
      mode: r.mode,
      difficulty: difficultyFromConfig(r.modeConfig)?.key,
      selfScore: isA ? r.aScore : r.bScore,
      oppScore: isA ? r.bScore : r.aScore,
      selfXp: isA ? r.aXpAwarded : r.bXpAwarded,
      winnerId: r.winnerId,
      endedReason: r.endedReason,
      endedAt: r.endedAt,
      opponent: byId.get(isA ? r.bId : r.aId),
    }
  })
}

export async function getMatchForPlayer(userId: string, matchId: string) {
  const match = await prisma.pkMatch.findUnique({ where: { id: matchId } })
  if (!match) return { ok: false as const, code: 'NOT_FOUND' as const }
  if (match.aId !== userId && match.bId !== userId) return { ok: false as const, code: 'FORBIDDEN' as const }
  return { ok: true as const, match }
}

export async function getMatchView(userId: string, matchId: string) {
  const access = await getMatchForPlayer(userId, matchId)
  if (!access.ok) return access
  let match = access.match
  const live = getMatch(matchId)
  if (live?.phase === 'finished') {
    try { await waitForSettlement(matchId) } catch { /* persisted status below exposes pending settlement */ }
    match = await prisma.pkMatch.findUniqueOrThrow({ where: { id: matchId } })
  } else if (!live && !match.endedAt) {
    // A restart loses live state. Report an interrupted game, never a fake loss.
    await prisma.pkMatch.updateMany({ where: { id: matchId, endedAt: null }, data: { endedAt: new Date(), endedReason: 'interrupted' } })
    match = await prisma.pkMatch.findUniqueOrThrow({ where: { id: matchId } })
  }
  const state = (live && viewFor(matchId, userId)) || {
    type: 'state' as const, seq: Number.MAX_SAFE_INTEGER, phase: 'finished' as const, total: TOTAL_QUESTIONS,
    scores: { [match.aId]: match.aScore, [match.bId]: match.bScore },
    answered: { [match.aId]: TOTAL_QUESTIONS, [match.bId]: TOTAL_QUESTIONS },
    questionIndex: TOTAL_QUESTIONS, currentQuestion: null, preloadSignId: null, graceRemainingMs: null, countdownRemainingMs: 0,
    endReason: match.endedReason, winnerId: match.winnerId,
  }
  return { ok: true as const, meta: {
    matchId, theme: match.theme, mode: match.mode, modeConfig: match.modeConfig,
    aId: match.aId, bId: match.bId, selfId: userId,
  }, state: { ...state, settled: !!match.endedAt,
    selfXp: match.endedAt ? (userId === match.aId ? match.aXpAwarded : match.bXpAwarded) : undefined,
  } }
}
