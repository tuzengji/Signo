import { randomInt } from 'node:crypto'
import type { PkDifficulty } from './difficulty'
import type { PkTheme } from './types'

/* 联机对战的房间。两个人各自登录，凭房间号进到同一个房间，房主点开始后两边同时开局。
 * 房间只存在内存里（和对局状态一样），服务重启就没了。 */

export type RoomPlayer = { id: string; nickname: string; tier: number; avatar: string }

export type RoomView = {
  type: 'room'
  code: string
  theme: PkTheme
  difficulty: PkDifficulty
  host: RoomPlayer
  guest: RoomPlayer | null
  /** 正在进行的那一局；有值时两边都该进对局页 */
  matchId: string | null
  /** 此刻开着房间页的人。对手不在场时不能开始 */
  present: string[]
}

export type RoomEvent = RoomView | { type: 'closed' }

type Subscriber = { userId: string; send: (e: RoomEvent) => void }

type Room = {
  view: RoomView
  subscribers: Set<Subscriber>
  expireTimer: NodeJS.Timeout | null
  starting: boolean
}

const IDLE_MS = 15 * 60_000

const shared = globalThis as unknown as { handingoRooms?: Map<string, Room> }
const ROOMS = shared.handingoRooms ??= new Map<string, Room>()

function broadcast(room: Room, event: RoomEvent) {
  for (const s of room.subscribers) {
    try { s.send(event) } catch {}
  }
}

function touch(room: Room) {
  if (room.expireTimer) clearTimeout(room.expireTimer)
  room.expireTimer = setTimeout(() => closeRoom(room.view.code), IDLE_MS)
  room.expireTimer.unref?.()
}

function closeRoom(code: string) {
  const room = ROOMS.get(code)
  if (!room) return
  if (room.expireTimer) clearTimeout(room.expireTimer)
  ROOMS.delete(code)
  broadcast(room, { type: 'closed' })
  room.subscribers.clear()
}

function update(room: Room, patch: Partial<RoomView>) {
  room.view = { ...room.view, ...patch, present: [...new Set([...room.subscribers].map((s) => s.userId))] }
  touch(room)
  broadcast(room, room.view)
}

/** 开一个房间。一个人同时只留一个自己开的房间，再开就把旧的关掉。 */
export function createRoom(host: RoomPlayer, theme: PkTheme, difficulty: PkDifficulty): RoomView {
  for (const room of [...ROOMS.values()]) {
    if (room.view.host.id === host.id && !room.view.matchId) closeRoom(room.view.code)
  }
  let code = ''
  do { code = String(randomInt(1000, 10000)) } while (ROOMS.has(code))
  const room: Room = {
    view: { type: 'room', code, theme, difficulty, host, guest: null, matchId: null, present: [] },
    subscribers: new Set(),
    expireTimer: null,
    starting: false,
  }
  ROOMS.set(code, room)
  touch(room)
  return room.view
}

export type JoinResult = { ok: true; room: RoomView } | { ok: false; code: 'NOT_FOUND' | 'FULL' }

/** 进房间。房主和已经在里面的人再进一次，等于回到房间。 */
export function joinRoom(code: string, player: RoomPlayer): JoinResult {
  const room = ROOMS.get(code)
  if (!room) return { ok: false, code: 'NOT_FOUND' }
  const { host, guest } = room.view
  if (host.id === player.id || guest?.id === player.id) { touch(room); return { ok: true, room: room.view } }
  if (guest) return { ok: false, code: 'FULL' }
  update(room, { guest: player })
  return { ok: true, room: room.view }
}

/** 离开房间。房主离开，房间就关了；对局进行中不处理。 */
export function leaveRoom(code: string, userId: string) {
  const room = ROOMS.get(code)
  if (!room || room.view.matchId) return
  if (room.view.host.id === userId) closeRoom(code)
  else if (room.view.guest?.id === userId) update(room, { guest: null })
}

export function configureRoom(code: string, userId: string, patch: { theme?: PkTheme; difficulty?: PkDifficulty }): RoomView | null {
  const room = ROOMS.get(code)
  if (!room || room.view.host.id !== userId || room.view.matchId || room.starting) return null
  update(room, patch)
  return room.view
}

export function getRoom(code: string): RoomView | null {
  return ROOMS.get(code)?.view ?? null
}

export function isInRoom(code: string, userId: string): boolean {
  const view = ROOMS.get(code)?.view
  return !!view && (view.host.id === userId || view.guest?.id === userId)
}

export type StartCheck =
  | { ok: true; room: RoomView & { guest: RoomPlayer } }
  | { ok: false; code: 'NOT_FOUND' | 'NOT_HOST' | 'NO_OPPONENT' | 'IN_MATCH' }

/** 房主点开始：先占住房间，防止连点两下开出两局。建局成功后调 setRoomMatch，失败调 releaseRoom。 */
export function claimStart(code: string, userId: string): StartCheck {
  const room = ROOMS.get(code)
  if (!room) return { ok: false, code: 'NOT_FOUND' }
  if (room.view.host.id !== userId) return { ok: false, code: 'NOT_HOST' }
  if (!room.view.guest || !room.view.present.includes(room.view.guest.id)) return { ok: false, code: 'NO_OPPONENT' }
  if (room.view.matchId || room.starting) return { ok: false, code: 'IN_MATCH' }
  room.starting = true
  return { ok: true, room: { ...room.view, guest: room.view.guest } }
}

export function releaseRoom(code: string) {
  const room = ROOMS.get(code)
  if (room) room.starting = false
}

/** 对局开出来了（matchId）或者打完了（null）。打完后房间还在，两人可以直接再来一局。 */
export function setRoomMatch(code: string, matchId: string | null) {
  const room = ROOMS.get(code)
  if (!room) return
  room.starting = false
  update(room, { matchId })
}

export function subscribeRoom(code: string, userId: string, send: (e: RoomEvent) => void): () => void {
  const room = ROOMS.get(code)
  if (!room) { send({ type: 'closed' }); return () => {} }
  const subscriber = { userId, send }
  room.subscribers.add(subscriber)
  update(room, {}) // 把「我在场」告诉房间里的人，自己也收到一份最新状态
  return () => {
    if (!room.subscribers.delete(subscriber) || ROOMS.get(code) !== room) return
    update(room, {})
  }
}

/** Tests only. */
export function __resetRooms() {
  for (const code of [...ROOMS.keys()]) closeRoom(code)
}
