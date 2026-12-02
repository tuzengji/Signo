import { prisma } from '@/lib/db'
import type { Prisma } from '@/generated/prisma/client'
import { transaction, type Transaction } from '@/lib/transaction'
import { logger } from '@/lib/logger'
import { buildPkQuestionSet } from './questionBank'
import { createMatchCore, type MatchCore } from './matchEngine'
import { spawnMatch, getMatch, snapshot, waitForSettlement } from './matchStore'
import { awardPkXp } from './awardXp'
import type { PkMode, PkTheme, PkQuestionInternal } from './types'
import { TOTAL_QUESTIONS } from './types'
import { pkDifficulty, difficultyFromConfig, type PkDifficulty } from './difficulty'

const INVITE_TTL_MS = 60_000

export type InviteCreateResult =
  | { ok: true; inviteId: string; expiresAt: Date }
  | {
      ok: false
      code: 'NOT_FOUND' | 'SELF' | 'NOT_FRIEND' | 'PENDING_EXISTS'
    }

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

export async function createInvite(args: {
  inviterId: string
  friendCode: string
  theme: PkTheme
  mode: PkMode
  modeConfig: Record<string, unknown>
  difficulty?: PkDifficulty
}, db?: Transaction): Promise<InviteCreateResult> {
  if (!db) return transaction((tx) => createInvite(args, tx))
  const target = await db.user.findUnique({
    where: { friendCode: args.friendCode.trim().toUpperCase() },
    select: { id: true },
  })
  if (!target) return { ok: false, code: 'NOT_FOUND' }
  if (target.id === args.inviterId) return { ok: false, code: 'SELF' }
  const [friendA, friendB] = canonicalPair(args.inviterId, target.id)
  if (!await db.friendship.findUnique({ where: { userAId_userBId: { userAId: friendA, userBId: friendB } } })) return { ok: false, code: 'NOT_FRIEND' }

  const now = new Date()
  // Lazy timeout sweep for any of my pending invites against this user.
  const pair = [{ inviterId: args.inviterId, inviteeId: target.id }, { inviterId: target.id, inviteeId: args.inviterId }]
  await db.pkInvite.updateMany({
    where: {
      OR: pair,
      status: 'pending',
      expiresAt: { lt: now },
    },
    data: { status: 'timeout' },
  })
  const existing = await db.pkInvite.findFirst({
    where: { OR: pair, status: 'pending' },
  })
  if (existing) return { ok: false, code: 'PENDING_EXISTS' }

  const invite = await db.pkInvite.create({
    data: {
      inviterId: args.inviterId,
      inviteeId: target.id,
      theme: args.theme,
      mode: args.mode,
      modeConfig: JSON.stringify({ ...args.modeConfig, difficulty: args.difficulty ?? 'seedling' }),
      status: 'pending',
      expiresAt: new Date(now.getTime() + INVITE_TTL_MS),
    },
  })
  return { ok: true, inviteId: invite.id, expiresAt: invite.expiresAt }
}

export type InboxInvite = {
  id: string
  inviterId: string
  inviterNickname: string
  inviterFriendCode: string
  inviterTier: number
  theme: string
  mode: string
  modeConfig: string
  expiresAt: Date
}

export async function listInbox(userId: string): Promise<InboxInvite[]> {
  const now = new Date()
  await prisma.pkInvite.updateMany({
    where: { inviteeId: userId, status: 'pending', expiresAt: { lt: now } },
    data: { status: 'timeout' },
  })
  const rows = await prisma.pkInvite.findMany({
    where: { inviteeId: userId, status: 'pending' },
    include: {
      inviter: { select: { id: true, nickname: true, friendCode: true, tier: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  return rows.map((r) => ({
    id: r.id,
    inviterId: r.inviter.id,
    inviterNickname: r.inviter.nickname,
    inviterFriendCode: r.inviter.friendCode,
    inviterTier: r.inviter.tier,
    theme: r.theme,
    mode: r.mode,
    modeConfig: r.modeConfig,
    expiresAt: r.expiresAt,
  }))
}

export type RespondResult =
  | { ok: true; matchId?: string; accepted: boolean }
  | { ok: false; code: 'NOT_FOUND' | 'NOT_INVITEE' | 'EXPIRED' | 'BAD_STATUS' | 'NOT_FRIEND' }

export type CancelInviteResult =
  | { ok: true }
  | { ok: false; code: 'NOT_FOUND' | 'NOT_INVITER' | 'BAD_STATUS' }

async function respondInviteInTransaction(args: {
  userId: string
  inviteId: string
  accept: boolean
}, db: Transaction): Promise<RespondResult & { core?: MatchCore }> {
  const invite = await db.pkInvite.findUnique({ where: { id: args.inviteId } })
  if (!invite) return { ok: false, code: 'NOT_FOUND' }
  if (invite.inviteeId !== args.userId) return { ok: false, code: 'NOT_INVITEE' }
  if (invite.status !== 'pending') return { ok: false, code: 'BAD_STATUS' }
  if (invite.expiresAt < new Date()) {
    await db.pkInvite.update({
      where: { id: invite.id },
      data: { status: 'timeout' },
    })
    return { ok: false, code: 'EXPIRED' }
  }
  if (!args.accept) {
    await db.pkInvite.update({
      where: { id: invite.id },
      data: { status: 'declined', respondedAt: new Date() },
    })
    return { ok: true, accepted: false }
  }

  const theme = invite.theme as PkTheme
  const [friendA, friendB] = canonicalPair(invite.inviterId, invite.inviteeId)
  if (!await db.friendship.findUnique({ where: { userAId_userBId: { userAId: friendA, userBId: friendB } } })) return { ok: false, code: 'NOT_FRIEND' }
  const mode = invite.mode as PkMode
  const modeConfig = JSON.parse(invite.modeConfig || '{}') as { totalSec?: number; difficulty?: PkDifficulty }
  const seed = Date.now() ^ Math.floor(Math.random() * 0xffff)
  const questions: PkQuestionInternal[] = buildPkQuestionSet(theme, rand(seed), TOTAL_QUESTIONS, pkDifficulty(modeConfig.difficulty).key)

  const [aId, bId] = canonicalPair(invite.inviterId, invite.inviteeId)
  const match = await db.pkMatch.create({
    data: {
      theme: invite.theme,
      mode: invite.mode,
      modeConfig: JSON.stringify(modeConfig),
      aId, bId,
      questionsJson: JSON.stringify(questions),
    },
  })
  await db.pkInvite.update({
    where: { id: invite.id },
    data: { status: 'accepted', matchId: match.id, respondedAt: new Date() },
  })

  const core = createMatchCore({
    matchId: match.id,
    theme: invite.theme,
    mode,
    modeConfig,
    aId, bId,
    questions,
    now: Date.now(),
  })
  return { ok: true, accepted: true, matchId: match.id, core }
}

export async function respondInvite(args: { userId: string; inviteId: string; accept: boolean }): Promise<RespondResult> {
  const result = await transaction((db) => respondInviteInTransaction(args, db))
  if (result.ok && result.core) {
    spawnMatch(result.core, async (core) => {
      try { await awardPkXp(core) } catch (err) {
        logger.error({ err, matchId: core.matchId }, 'pk: reward settlement failed')
        throw err
      }
    })
  }
  if (!result.ok) return result
  return { ok: true, accepted: result.accepted, matchId: result.matchId }
}

export async function cancelInvite(args: {
  userId: string
  inviteId: string
}, db?: Transaction): Promise<CancelInviteResult> {
  if (!db) return transaction((tx) => cancelInvite(args, tx))
  const invite = await db.pkInvite.findUnique({ where: { id: args.inviteId } })
  if (!invite) return { ok: false, code: 'NOT_FOUND' }
  if (invite.inviterId !== args.userId) return { ok: false, code: 'NOT_INVITER' }
  if (invite.status !== 'pending') return { ok: false, code: 'BAD_STATUS' }

  await db.pkInvite.update({
    where: { id: invite.id },
    data: { status: 'cancelled', respondedAt: new Date() },
  })
  return { ok: true }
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
    select: { id: true, nickname: true, friendCode: true, tier: true },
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
    opponent: { id: string; nickname: string; friendCode: string; tier: number } | undefined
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

export type _PrismaTx = Prisma.TransactionClient // re-export for tests if needed

export async function getInviteStatus(userId: string, inviteId: string) {
  let invite = await prisma.pkInvite.findUnique({ where: { id: inviteId } })
  if (!invite) return { ok: false as const, code: 'NOT_FOUND' as const }
  if (invite.inviterId !== userId) return { ok: false as const, code: 'FORBIDDEN' as const }
  if (invite.status === 'pending' && invite.expiresAt < new Date()) {
    await prisma.pkInvite.updateMany({ where: { id: inviteId, status: 'pending', expiresAt: { lt: new Date() } }, data: { status: 'timeout' } })
    invite = await prisma.pkInvite.findUniqueOrThrow({ where: { id: inviteId } })
  }
  return { ok: true as const, status: invite.status, matchId: invite.matchId }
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
  const state = live ? snapshot(live) : {
    type: 'state' as const, phase: 'finished' as const, questionIndex: TOTAL_QUESTIONS - 1,
    scores: { [match.aId]: match.aScore, [match.bId]: match.bScore },
    countdownRemainingMs: 0, currentQuestion: null, questionDeadlineMs: null,
    endReason: match.endedReason, winnerId: match.winnerId, answeredUserIds: [],
  }
  return { ok: true as const, meta: {
    matchId, theme: match.theme, mode: match.mode, modeConfig: match.modeConfig,
    aId: match.aId, bId: match.bId, selfId: userId,
  }, state: { ...state, settled: !!match.endedAt,
    selfXp: match.endedAt ? (userId === match.aId ? match.aXpAwarded : match.bXpAwarded) : undefined,
  } }
}
