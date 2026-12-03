import { describe, it, expect } from 'vitest'
import { LEVEL_XP, MAX_LEVEL, levelForXp, levelProgress } from '@/lib/progress/level'

describe('levels', () => {
  it('has seven levels with rising thresholds', () => {
    expect(MAX_LEVEL).toBe(7)
    expect(LEVEL_XP[0]).toBe(0)
    for (let i = 1; i < LEVEL_XP.length; i++) expect(LEVEL_XP[i]).toBeGreaterThan(LEVEL_XP[i - 1])
  })

  it('moves up exactly when the threshold is reached', () => {
    expect(levelForXp(0)).toBe(1)
    expect(levelForXp(LEVEL_XP[1] - 1)).toBe(1)
    expect(levelForXp(LEVEL_XP[1])).toBe(2)
    expect(levelForXp(LEVEL_XP[6])).toBe(7)
    expect(levelForXp(10 ** 9)).toBe(7)
  })

  it('reports progress inside the current level', () => {
    const start = levelProgress(LEVEL_XP[1])
    expect(start).toMatchObject({ level: 2, gained: 0, percent: 0, max: false, remaining: LEVEL_XP[2] - LEVEL_XP[1] })
    const half = levelProgress(LEVEL_XP[1] + (LEVEL_XP[2] - LEVEL_XP[1]) / 2)
    expect(half.percent).toBe(50)
    expect(levelProgress(LEVEL_XP[6] + 500)).toMatchObject({ level: 7, max: true, remaining: 0, percent: 100 })
  })
})
