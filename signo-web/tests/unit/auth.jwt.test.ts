import { describe, it, expect } from 'vitest'
import { signSession, verifySession } from '@/lib/auth/jwt'

describe('jwt session', () => {
  it('roundtrips payload', async () => {
    const t = await signSession({ uid: 'user-1', pk: 'passport-key' })
    const p = await verifySession(t)
    expect(p?.uid).toBe('user-1')
    expect(p?.pk).toBe('passport-key')
  })

  it('rejects sessions issued before passport login (no pk)', async () => {
    const { SignJWT } = await import('jose')
    const legacy = await new SignJWT({ uid: 'user-1' })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode('test-secret-must-be-at-least-32-chars-long'))
    expect(await verifySession(legacy)).toBeNull()
  })

  it('rejects tampered token', async () => {
    const t = await signSession({ uid: 'user-1', pk: 'passport-key' })
    expect(await verifySession(t + 'x')).toBeNull()
  })

  it('rejects gibberish', async () => {
    expect(await verifySession('not-a-jwt')).toBeNull()
  })
})
