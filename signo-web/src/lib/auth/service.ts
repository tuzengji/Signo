import { randomBytes } from 'node:crypto'
import { prisma } from '@/lib/db'
import { hashPassword, verifyPassword } from './password'
import type { SessionUser } from './types'
import type { LoginInput, RegisterInput } from './auth.schema'

export type AuthError =
  | { ok: false; code: 'USERNAME_TAKEN' }
  | { ok: false; code: 'INVALID_CREDENTIALS' }

export type AuthSuccess = { ok: true; user: SessionUser }
export type AuthResult = AuthSuccess | AuthError

const CODE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'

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
  role: string
}): SessionUser {
  return {
    id: u.id,
    username: u.username,
    nickname: u.nickname,
    friendCode: u.friendCode,
    tier: u.tier,
    role: u.role === 'admin' ? 'admin' : 'user',
  }
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const exists = await prisma.user.findUnique({
    where: { username: input.username },
  })
  if (exists) return { ok: false, code: 'USERNAME_TAKEN' }

  const passwordHash = await hashPassword(input.password)
  // 两个人同时注册同一个名字，或好友码恰好撞上已有的：前者告诉用户换名字，后者换一个码再试。
  for (let attempt = 0; ; attempt++) {
    try {
      const created = await prisma.user.create({
        data: {
          username: input.username,
          nickname: input.nickname,
          passwordHash,
          friendCode: friendCode(),
        },
      })
      return { ok: true, user: toSessionUser(created) }
    } catch (error) {
      const conflict = uniqueConflict(error)
      if (conflict === null) throw error
      if (conflict.includes('username')) return { ok: false, code: 'USERNAME_TAKEN' }
      if (attempt >= 4) {
        const taken = await prisma.user.findUnique({ where: { username: input.username } })
        if (taken) return { ok: false, code: 'USERNAME_TAKEN' }
        throw error
      }
    }
  }
}

export async function authenticateUser(input: LoginInput): Promise<AuthResult> {
  const u = await prisma.user.findUnique({ where: { username: input.username } })
  if (!u) return { ok: false, code: 'INVALID_CREDENTIALS' }
  const okPw = await verifyPassword(input.password, u.passwordHash)
  if (!okPw) return { ok: false, code: 'INVALID_CREDENTIALS' }
  return { ok: true, user: toSessionUser(u) }
}
