import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/db', () => ({ prisma: {} }))

import { cleanMessage, MESSAGE_MAX } from '@/lib/social/chat'

describe('cleanMessage', () => {
  it('一句话：去掉首尾空白和控制字符，空的不发', () => {
    expect(cleanMessage('text', '  你好  ')).toBe('你好')
    expect(cleanMessage('text', '你\u0000好\u0007')).toBe('你好')
    expect(cleanMessage('text', '   ')).toBeNull()
    expect(cleanMessage('text', '')).toBeNull()
  })

  it('一句话最多 200 个字（表情算一个字）', () => {
    expect(cleanMessage('text', '好'.repeat(MESSAGE_MAX))).toHaveLength(MESSAGE_MAX)
    expect(cleanMessage('text', '好'.repeat(MESSAGE_MAX + 1))).toBeNull()
    expect(cleanMessage('text', '😀'.repeat(MESSAGE_MAX))).not.toBeNull()
  })

  it('多个空行并成一个', () => {
    expect(cleanMessage('text', '第一行\n\n\n\n第二行')).toBe('第一行\n\n第二行')
  })

  it('加油不带内容；对战邀请只能是 4 位房间号', () => {
    expect(cleanMessage('cheer', '随便写点什么')).toBe('')
    expect(cleanMessage('room', '1234')).toBe('1234')
    expect(cleanMessage('room', '12345')).toBeNull()
    expect(cleanMessage('room', '<a>')).toBeNull()
  })
})
