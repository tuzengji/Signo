import { SignJWT, jwtVerify } from 'jose'
import { env } from '@/lib/env'
import type { SessionPayload } from './types'

function secretKey() {
  return new TextEncoder().encode(env().JWT_SECRET)
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secretKey())
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey())
    // 没有 pk 的是接入通行证之前签发的旧登录态，不再承认
    if (typeof payload.uid !== 'string' || typeof payload.pk !== 'string') return null
    return { uid: payload.uid, pk: payload.pk }
  } catch {
    return null
  }
}
