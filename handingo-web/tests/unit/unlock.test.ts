import { describe, expect, it } from 'vitest'
import { INITIAL_OPEN, trackAccess, type TrackUnit } from '@/lib/curriculum/unlock'

type State = 'new' | 'started' | 'done' | 'chosen' | 'chosen-done'
const unit = (id: string, state: State = 'new'): TrackUnit => ({
  id, completed: state === 'done' || state === 'chosen-done', started: state !== 'new' && state !== 'chosen', chosen: state.startsWith('chosen'),
})
const track = (...states: State[]) => states.map((state, i) => unit(`u${i + 1}`, state))
const fresh = (count: number) => track(...Array.from({ length: count }, () => 'new' as const))

describe('trackAccess', () => {
  it('一开始开着前 5 个，其余锁着，没有名额', () => {
    expect(INITIAL_OPEN).toBe(5)
    expect(trackAccess(fresh(8))).toEqual({ locked: ['u6', 'u7', 'u8'], credits: 0 })
    expect(trackAccess(fresh(3))).toEqual({ locked: [], credits: 0 })
  })

  it('每通关一个单元得一个名额', () => {
    expect(trackAccess(track('done', 'new', 'new', 'new', 'new', 'new', 'new')).credits).toBe(1)
    expect(trackAccess(track('done', 'done', 'started', 'new', 'new', 'new', 'new', 'new')).credits).toBe(2)
  })

  it('挑开一个单元用掉一个名额，挑开的单元就开着', () => {
    const access = trackAccess(track('done', 'new', 'new', 'new', 'new', 'new', 'chosen', 'new'))
    expect(access).toEqual({ locked: ['u6', 'u8'], credits: 0 })
  })

  it('挑开的单元通关后又得一个名额', () => {
    expect(trackAccess(track('done', 'new', 'new', 'new', 'new', 'new', 'chosen-done', 'new'))).toEqual({ locked: ['u6', 'u8'], credits: 1 })
  })

  it('直接考过综合复习的锁着的单元也算通关，得一个名额', () => {
    expect(trackAccess(track('new', 'new', 'new', 'new', 'new', 'new', 'done', 'new'))).toEqual({ locked: ['u6', 'u8'], credits: 1 })
  })

  it('没有锁着的单元时名额没有用处，记 0；名额不会多过锁着的单元数', () => {
    expect(trackAccess(track('done', 'done', 'done')).credits).toBe(0)
    expect(trackAccess(track('done', 'done', 'done', 'done', 'done', 'new')).credits).toBe(1)
  })

  it('早先规则下学过一部分的单元保持开着，不占名额', () => {
    expect(trackAccess(track('new', 'new', 'new', 'new', 'new', 'new', 'started', 'new'))).toEqual({ locked: ['u6', 'u8'], credits: 0 })
  })
})
