import { describe, it, expect } from 'vitest'
import { AVATARS, AVATAR_SPECIES, DEFAULT_AVATAR, avatarInfo, avatarKey } from '@/lib/profile/avatars'
import { BIO_MAX, NICKNAME_MAX, ProfileInput } from '@/lib/profile/profile.schema'
import { existsSync } from 'node:fs'

describe('avatars', () => {
  it('the default avatar is the orange pixel cat, also for values that are not a known animal', () => {
    expect(DEFAULT_AVATAR).toBe('cat-orange')
    expect(avatarKey('default')).toBe('cat-orange')
    expect(avatarKey(null)).toBe('cat-orange')
    expect(avatarKey('../../etc/passwd')).toBe('cat-orange')
    expect(avatarKey('dog-shiba')).toBe('dog-shiba')
    expect(avatarInfo('bear-panda')).toMatchObject({ label: '大熊猫', species: 'bear' })
  })

  it('still understands the six short names stored by the first version', () => {
    expect(avatarKey('orange')).toBe('cat-orange')
    expect(avatarKey('black')).toBe('cat-black')
    expect(avatarKey('grey')).toBe('cat-blue')
    expect(avatarInfo('siamese').label).toBe('暹罗猫')
  })

  it('every avatar has its picture, a unique key, and belongs to a listed animal with several breeds', () => {
    const species = AVATAR_SPECIES.map((item) => item.key)
    expect(new Set(AVATARS.map((avatar) => avatar.key)).size).toBe(AVATARS.length)
    for (const avatar of AVATARS) {
      expect(existsSync(`public/art/avatars/${avatar.key}.svg`)).toBe(true)
      expect(species).toContain(avatar.species)
      expect(avatar.key.startsWith(`${avatar.species}-`)).toBe(true)
    }
    for (const key of species) expect(AVATARS.filter((avatar) => avatar.species === key).length).toBeGreaterThanOrEqual(4)
    expect(AVATARS.filter((avatar) => avatar.species === 'cat').length).toBeGreaterThanOrEqual(10)
  })
})

describe('profile input', () => {
  it('accepts any subset of the three fields', () => {
    expect(ProfileInput.parse({})).toEqual({})
    expect(ProfileInput.parse({ avatar: 'rabbit-lop' })).toEqual({ avatar: 'rabbit-lop' })
    expect(ProfileInput.parse({ nickname: '小林', bio: '慢慢学' })).toEqual({ nickname: '小林', bio: '慢慢学' })
  })

  it('keeps nickname and bio on one line', () => {
    expect(ProfileInput.parse({ nickname: '  小\n林  ', bio: ' 一句\n\n话 \t 两句话 ' })).toEqual({ nickname: '小 林', bio: '一句 话 两句话' })
  })

  it('rejects an empty or overlong nickname, an overlong bio and an unknown avatar', () => {
    expect(ProfileInput.safeParse({ nickname: '   ' }).success).toBe(false)
    expect(ProfileInput.safeParse({ nickname: '林'.repeat(NICKNAME_MAX) }).success).toBe(true)
    expect(ProfileInput.safeParse({ nickname: '林'.repeat(NICKNAME_MAX + 1) }).success).toBe(false)
    expect(ProfileInput.safeParse({ bio: '' }).success).toBe(true)
    expect(ProfileInput.safeParse({ bio: '字'.repeat(BIO_MAX + 1) }).success).toBe(false)
    expect(ProfileInput.safeParse({ avatar: 'dog' }).success).toBe(false)
    expect(ProfileInput.safeParse({ avatar: 'orange' }).success).toBe(false)
  })
})
