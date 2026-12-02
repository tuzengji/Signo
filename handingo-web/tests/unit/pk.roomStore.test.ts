import { describe, it, expect, beforeEach } from 'vitest'
import {
  __resetRooms, claimStart, configureRoom, createRoom, getRoom, joinRoom, leaveRoom, releaseRoom,
  setRoomMatch, subscribeRoom, type RoomEvent,
} from '@/lib/pk/roomStore'

const host = { id: 'h', nickname: '房主', tier: 1, avatar: 'cat-orange' }
const guest = { id: 'g', nickname: '客人', tier: 2, avatar: 'cat-black' }
const other = { id: 'x', nickname: '路人', tier: 1, avatar: 'cat-white' }

beforeEach(() => __resetRooms())

describe('pk rooms', () => {
  it('creates a room with a 4-digit code and only the host inside', () => {
    const room = createRoom(host, '常用语', 'leaf')
    expect(room.code).toMatch(/^\d{4}$/)
    expect(room).toMatchObject({ theme: '常用语', difficulty: 'leaf', host, guest: null, matchId: null })
  })

  it('opening a second room closes the first one', () => {
    const first = createRoom(host, '常用语', 'leaf')
    const second = createRoom(host, '数字', 'seedling')
    expect(getRoom(first.code)).toBeNull()
    expect(getRoom(second.code)).not.toBeNull()
  })

  it('lets one guest in, lets members come back, and turns a third person away', () => {
    const { code } = createRoom(host, '常用语', 'leaf')
    expect(joinRoom('0000' === code ? '0001' : '0000', guest)).toEqual({ ok: false, code: 'NOT_FOUND' })
    expect(joinRoom(code, guest)).toMatchObject({ ok: true, room: { guest } })
    expect(joinRoom(code, guest).ok).toBe(true)
    expect(joinRoom(code, host)).toMatchObject({ ok: true, room: { host, guest } })
    expect(joinRoom(code, other)).toEqual({ ok: false, code: 'FULL' })
  })

  it('pushes changes to everyone listening and tracks who is present', () => {
    const { code } = createRoom(host, '常用语', 'leaf')
    const seen: RoomEvent[] = []
    const stop = subscribeRoom(code, host.id, (e) => seen.push(e))
    expect(seen.at(-1)).toMatchObject({ type: 'room', present: ['h'] })
    joinRoom(code, guest)
    expect(seen.at(-1)).toMatchObject({ type: 'room', guest })
    const stopGuest = subscribeRoom(code, guest.id, () => {})
    expect(seen.at(-1)).toMatchObject({ present: ['h', 'g'] })
    stopGuest()
    expect(seen.at(-1)).toMatchObject({ present: ['h'] })
    stop()
  })

  it('only the host can change the settings', () => {
    const { code } = createRoom(host, '常用语', 'leaf')
    joinRoom(code, guest)
    expect(configureRoom(code, guest.id, { theme: '数字' })).toBeNull()
    expect(configureRoom(code, host.id, { theme: '数字', difficulty: 'tree' })).toMatchObject({ theme: '数字', difficulty: 'tree' })
  })

  it('starts only when the host asks and the guest is in the room right now', () => {
    const { code } = createRoom(host, '常用语', 'leaf')
    expect(claimStart(code, host.id)).toEqual({ ok: false, code: 'NO_OPPONENT' })
    joinRoom(code, guest)
    // 进过房间但没开着房间页，不算在场
    expect(claimStart(code, host.id)).toEqual({ ok: false, code: 'NO_OPPONENT' })
    const stop = subscribeRoom(code, guest.id, () => {})
    expect(claimStart(code, guest.id)).toEqual({ ok: false, code: 'NOT_HOST' })
    expect(claimStart(code, host.id).ok).toBe(true)
    // 连点两下不会开出两局
    expect(claimStart(code, host.id)).toEqual({ ok: false, code: 'IN_MATCH' })
    releaseRoom(code)
    expect(claimStart(code, host.id).ok).toBe(true)
    stop()
  })

  it('keeps the room through a match so the same two can play again', () => {
    const { code } = createRoom(host, '常用语', 'leaf')
    joinRoom(code, guest)
    const stop = subscribeRoom(code, guest.id, () => {})
    claimStart(code, host.id)
    setRoomMatch(code, 'match-1')
    expect(getRoom(code)?.matchId).toBe('match-1')
    expect(claimStart(code, host.id)).toEqual({ ok: false, code: 'IN_MATCH' })
    leaveRoom(code, host.id) // 对局进行中，离开不生效
    expect(getRoom(code)).not.toBeNull()
    setRoomMatch(code, null)
    expect(claimStart(code, host.id).ok).toBe(true)
    stop()
  })

  it('a guest leaving frees the seat; the host leaving closes the room', () => {
    const { code } = createRoom(host, '常用语', 'leaf')
    joinRoom(code, guest)
    const seen: RoomEvent[] = []
    subscribeRoom(code, guest.id, (e) => seen.push(e))
    leaveRoom(code, guest.id)
    expect(getRoom(code)?.guest).toBeNull()
    expect(joinRoom(code, other).ok).toBe(true)
    leaveRoom(code, host.id)
    expect(getRoom(code)).toBeNull()
    expect(seen.at(-1)).toEqual({ type: 'closed' })
  })
})
