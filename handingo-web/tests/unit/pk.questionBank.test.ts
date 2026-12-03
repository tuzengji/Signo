import { describe, it, expect } from 'vitest'
import { buildPkQuestionSet, getPkPool, pkPoolSizes } from '@/lib/pk/questionBank'
import { PK_DIFFICULTY_KEYS } from '@/lib/pk/difficulty'
import { forgetAllSigns, recentSigns, rememberSigns } from '@/lib/pk/recent'

function seeded(seed = 7) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('pk question bank: the whole dictionary, split only by difficulty', () => {
  it('every difficulty has a pool far larger than one match', () => {
    const sizes = pkPoolSizes()
    for (const difficulty of PK_DIFFICULTY_KEYS) expect(sizes[difficulty]).toBeGreaterThanOrEqual(60)
  })

  it('a word sits in one pool only once, with a short clean label', () => {
    for (const difficulty of PK_DIFFICULTY_KEYS) {
      const labels = getPkPool(difficulty).map((entry) => entry.label)
      expect(new Set(labels).size).toBe(labels.length)
      for (const label of labels) {
        expect([...label].length).toBeLessThanOrEqual(6)
        expect(label).not.toMatch(/[①-⑳❶-❿（）()、\s]/)
      }
    }
  })

  it('leaves out words that do not belong in a contest', () => {
    for (const difficulty of PK_DIFFICULTY_KEYS) {
      for (const { label } of getPkPool(difficulty)) expect(label).not.toMatch(/卖淫|强奸|吸毒|自杀|赌博|色情/)
    }
  })

  it.each(PK_DIFFICULTY_KEYS)('builds 15 questions for %s', (difficulty) => {
    const pool = new Map(getPkPool(difficulty).map((entry) => [entry.signId, entry]))
    const qs = buildPkQuestionSet(seeded(42), 15, difficulty)
    expect(qs.length).toBe(15)
    for (const q of qs) {
      expect(q.choices.length).toBe(4)
      expect(new Set(q.choices).size).toBe(4)
      expect(q.choices[q.answerIndex]).toBe(q.correctMeaning)
      // 干扰项不能是这个手势的另一个意思
      const meanings = pool.get(q.signId)!.meanings
      for (const [i, choice] of q.choices.entries()) if (i !== q.answerIndex) expect(meanings).not.toContain(choice)
    }
    expect(new Set(qs.map((q) => q.signId)).size).toBe(15)
    expect(new Set(qs.map((q) => q.correctMeaning)).size).toBe(15)
  })

  it('different rands produce different sets', () => {
    const a = buildPkQuestionSet(seeded(1)).map((q) => q.signId).join(',')
    const b = buildPkQuestionSet(seeded(99)).map((q) => q.signId).join(',')
    expect(a).not.toBe(b)
  })

  it('does not repeat words the players have just seen', () => {
    forgetAllSigns()
    const seen = new Set<number>()
    for (let round = 0; round < 4; round++) {
      const qs = buildPkQuestionSet(seeded(round + 1), 15, 'seedling', recentSigns(['a', 'b']))
      for (const q of qs) { expect(seen.has(q.signId)).toBe(false); seen.add(q.signId) }
      rememberSigns(['a', 'b'], qs.map((q) => q.signId))
    }
    expect(seen.size).toBe(60)
  })

  it('falls back to seen words only when the unseen ones run out', () => {
    const pool = getPkPool('seedling')
    const almostAll = new Set(pool.slice(5).map((entry) => entry.signId))
    const qs = buildPkQuestionSet(seeded(3), 15, 'seedling', almostAll)
    const ids = qs.map((q) => q.signId)
    for (const entry of pool.slice(0, 5)) expect(ids).toContain(entry.signId)
    expect(new Set(ids).size).toBe(15)
  })
})
