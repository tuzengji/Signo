import { describe, it, expect } from 'vitest'
import { tidyDescription } from '@/lib/signDb/text'

describe('sign descriptions', () => {
  it('replaces the empty quotes left where the book printed a small picture', () => {
    expect(tidyDescription('左手五指成“”形，虎口朝上。')).toBe('左手五指成如图所示的形状，虎口朝上。')
    expect(tidyDescription('在面前划一个“”形。')).toBe('在面前划一个如图所示的形状。')
    expect(tidyDescription('仿“”的笔画')).toBe('仿如图所示的笔画')
  })

  it('leaves ordinary quotes and empty values alone', () => {
    expect(tidyDescription('表示“万”字的横折钩')).toBe('表示“万”字的横折钩')
    expect(tidyDescription(null)).toBeNull()
    expect(tidyDescription('')).toBe('')
  })
})
