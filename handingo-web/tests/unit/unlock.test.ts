import { describe, expect, it } from 'vitest'
import { lockedUnitIds, type TrackUnit } from '@/lib/curriculum/unlock'

const unit = (id: string, state: 'done' | 'started' | 'new'): TrackUnit => ({ id, completed: state === 'done', started: state !== 'new' })

describe('lockedUnitIds', () => {
  it('新同学只开第一个单元', () => {
    expect(lockedUnitIds([unit('a', 'new'), unit('b', 'new'), unit('c', 'new')])).toEqual(['b', 'c'])
  })

  it('正在学的单元开着，它后面的锁着', () => {
    expect(lockedUnitIds([unit('a', 'done'), unit('b', 'started'), unit('c', 'new')])).toEqual(['c'])
  })

  it('通关一个，开下一个', () => {
    expect(lockedUnitIds([unit('a', 'done'), unit('b', 'new'), unit('c', 'new')])).toEqual(['c'])
    expect(lockedUnitIds([unit('a', 'done'), unit('b', 'done'), unit('c', 'new')])).toEqual([])
  })

  it('全部通关后没有锁着的', () => {
    expect(lockedUnitIds([unit('a', 'done'), unit('b', 'done')])).toEqual([])
    expect(lockedUnitIds([])).toEqual([])
  })

  it('以前跳着学过的单元保持开着，但不替后面的单元开门', () => {
    // 第一单元没学完，第三单元学过一部分（规则上线之前留下的进度）
    expect(lockedUnitIds([unit('a', 'started'), unit('b', 'new'), unit('c', 'started'), unit('d', 'new')])).toEqual(['b', 'd'])
    // 第三单元以前就通关了：它自己开着，第二、第四单元仍然要等前面的都通关
    expect(lockedUnitIds([unit('a', 'new'), unit('b', 'new'), unit('c', 'done'), unit('d', 'new')])).toEqual(['b', 'd'])
  })
})
