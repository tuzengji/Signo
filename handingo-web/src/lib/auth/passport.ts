import { createHash } from 'node:crypto'
import { cookies } from 'next/headers'

/* 手语分社统一通行证（https://shouyulove.cn/auth/）。
 * 手语多邻国和通行证在同一个域名下，浏览器会把通行证的会话 Cookie 一起带过来。
 * 这里把它转给本机的通行证服务核验，拿回用户 UUID 和打了码的手机号；手语多邻国自己不保存手机号。 */

const PASSPORT_URL = (process.env.PASSPORT_URL ?? 'http://127.0.0.1:8767').replace(/\/+$/, '')
export const PASSPORT_PROJECT = process.env.PASSPORT_PROJECT ?? 'handingo'

const SECURE_COOKIE = '__Host-shouyulove_account'
const PLAIN_COOKIE = 'shouyulove_account' // 通行证在本机 HTTP 调试时用的名字，线上不认

const TOKEN = /^[A-Za-z0-9._~-]{16,512}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type Passport = {
  /** 通行证用户 UUID，永久不变 */
  id: string
  /** 形如 138****8000，只用来给人看 */
  phoneMasked: string
  /** 当前通行证会话的指纹，手语多邻国的登录态跟它绑在一起 */
  key: string
}

export class PassportUnavailable extends Error {}

async function passportCookie(): Promise<{ name: string; value: string } | null> {
  const store = await cookies()
  const names = process.env.NODE_ENV === 'production' ? [SECURE_COOKIE] : [SECURE_COOKIE, PLAIN_COOKIE]
  for (const name of names) {
    const value = store.get(name)?.value
    if (value && TOKEN.test(value)) return { name, value }
  }
  return null
}

function fingerprint(token: string): string {
  return createHash('sha256').update(`handingo-passport:${token}`).digest('base64url').slice(0, 22)
}

/** 当前浏览器带来的通行证会话指纹；没有通行证 Cookie 时为 null。不访问通行证服务。 */
export async function currentPassportKey(): Promise<string | null> {
  const cookie = await passportCookie()
  return cookie ? fingerprint(cookie.value) : null
}

/** 向通行证服务核验当前会话。没登录返回 null；通行证服务连不上时抛 PassportUnavailable。 */
export async function readPassport(): Promise<Passport | null> {
  const cookie = await passportCookie()
  if (!cookie) return null
  let res: Response
  try {
    res = await fetch(`${PASSPORT_URL}/api/me?project=${encodeURIComponent(PASSPORT_PROJECT)}`, {
      headers: {
        Accept: 'application/json',
        Cookie: `${cookie.name}=${cookie.value}`,
        'X-Forwarded-Proto': cookie.name === SECURE_COOKIE ? 'https' : 'http',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
  } catch (error) {
    throw new PassportUnavailable('passport unreachable', { cause: error })
  }
  if (!res.ok) throw new PassportUnavailable(`passport responded ${res.status}`)
  const data = (await res.json().catch(() => null)) as { authenticated?: boolean; user?: { id?: unknown; phoneMasked?: unknown } } | null
  const id = data?.authenticated ? data.user?.id : null
  if (typeof id !== 'string' || !UUID.test(id)) return null
  const phoneMasked = typeof data?.user?.phoneMasked === 'string' ? data.user.phoneMasked : ''
  return { id: id.toLowerCase(), phoneMasked, key: fingerprint(cookie.value) }
}
