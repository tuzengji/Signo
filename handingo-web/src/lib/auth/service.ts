import { randomBytes } from 'node:crypto'
import { prisma } from '@/lib/db'
import { verifyPassword } from './password'
import type { SessionUser } from './types'
import { avatarKey } from '@/lib/profile/avatars'

/* 账号由手语分社统一通行证管理：一个通行证用户对应一个手语多邻国用户（User.passportId）。
 * 接入通行证之前用用户名和密码注册的旧账号，passportId 为空，可以由本人接到自己的通行证上。 */

const CODE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** 通行证用户没有手语多邻国密码。这个值不是合法的哈希，任何密码都对不上。 */
const NO_PASSWORD = '!passport'

/** 6 位好友码。固定长度，用系统随机源生成。 */
function friendCode(): string {
  let code = ''
  for (const byte of randomBytes(6)) code += CODE_ALPHABET[byte % CODE_ALPHABET.length]
  return code
}

/** Prisma 唯一约束冲突（P2002）落在了哪个字段上 */
function uniqueConflict(error: unknown): string | null {
  if (!error || typeof error !== 'object' || (error as { code?: unknown }).code !== 'P2002') return null
  const meta = (error as { meta?: { target?: unknown; driverAdapterError?: { cause?: { constraint?: { fields?: unknown } } } } }).meta
  return JSON.stringify([meta?.target, meta?.driverAdapterError?.cause?.constraint?.fields]) ?? ''
}

function toSessionUser(u: {
  id: string
  username: string
  nickname: string
  friendCode: string
  tier: number
  avatarSeed: string
  role: string
}): SessionUser {
  return {
    id: u.id,
    username: u.username,
    nickname: u.nickname,
    friendCode: u.friendCode,
    tier: u.tier,
    avatar: avatarKey(u.avatarSeed),
    role: u.role === 'admin' ? 'admin' : 'user',
  }
}

export async function findPassportUser(passportId: string): Promise<SessionUser | null> {
  const u = await prisma.user.findUnique({ where: { passportId } })
  return u ? toSessionUser(u) : null
}

/** 通行证用户第一次来手语多邻国：起个昵称，建一份新的进度。 */
export async function createPassportUser(passportId: string, nickname: string): Promise<SessionUser> {
  // 两个标签页同时提交，或好友码恰好撞上已有的：前者直接用已经建好的那份，后者换一个码再试。
  for (let attempt = 0; ; attempt++) {
    try {
      const created = await prisma.user.create({
        data: {
          passportId,
          username: `syl_${passportId.replace(/-/g, '')}`,
          nickname,
          passwordHash: NO_PASSWORD,
          friendCode: friendCode(),
        },
      })
      return toSessionUser(created)
    } catch (error) {
      const conflict = uniqueConflict(error)
      if (conflict === null) throw error
      const existing = await findPassportUser(passportId)
      if (existing) return existing
      if (attempt >= 4) throw error
    }
  }
}

export type ClaimResult =
  | { ok: true; user: SessionUser }
  | { ok: false; code: 'INVALID_CREDENTIALS' | 'ALREADY_LINKED' | 'PASSPORT_IN_USE' }

/** 把接入通行证之前的旧账号接到当前通行证上，原来的进度、好友和队伍都跟着过来。 */
export async function claimLegacyUser(passportId: string, username: string, password: string): Promise<ClaimResult> {
  if (await prisma.user.findUnique({ where: { passportId } })) return { ok: false, code: 'PASSPORT_IN_USE' }
  const u = await prisma.user.findUnique({ where: { username } })
  if (!u || !(await verifyPassword(password, u.passwordHash).catch(() => false))) return { ok: false, code: 'INVALID_CREDENTIALS' }
  if (u.passportId) return { ok: false, code: 'ALREADY_LINKED' }
  try {
    const linked = await prisma.user.updateMany({ where: { id: u.id, passportId: null }, data: { passportId } })
    if (linked.count !== 1) return { ok: false, code: 'ALREADY_LINKED' }
  } catch (error) {
    if (uniqueConflict(error) === null) throw error
    return { ok: false, code: 'PASSPORT_IN_USE' }
  }
  return { ok: true, user: toSessionUser(u) }
}
