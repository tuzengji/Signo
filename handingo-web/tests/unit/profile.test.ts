import { describe, it, expect } from 'vitest'
import { AVATARS, DEFAULT_AVATAR, avatarInfo, avatarKey } from '@/lib/profile/avatars'
import { BIO_MAX, NICKNAME_MAX, ProfileInput } from '@/lib/profile/profile.schema'
import { existsSync } from 'node:fs'

describe('avatars', () => {
  it('the default avatar is a pixel cat, also for values that are not a known cat', () => {
    expect(DEFAULT_AVATAR).toBe('orange')
    expect(avatarKey('default')).toBe('orange')
    expect(avatarKey(null)).toBe('orange')
    expect(avatarKey('../../etc/passwd')).toBe('orange')
    expect(avatarKey('black')).toBe('black')
    expect(avatarInfo('siamese').label).toBe('暹罗猫')
  })

  it('every avatar has its picture', () => {
    for (const avatar of AVATARS) expect(existsSync(`public/art/avatars/cat-${avatar.key}.svg`)).toBe(true)
  })
})

describe('profile input', () => {
  it('accepts any subset of the three fields', () => {
    expect(ProfileInput.parse({})).toEqual({})
    expect(ProfileInput.parse({ avatar: 'cow' })).toEqual({ avatar: 'cow' })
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
  })
})
