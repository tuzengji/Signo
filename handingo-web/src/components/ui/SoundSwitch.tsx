'use client'

import { useSyncExternalStore } from 'react'
import { feel, setSoundEnabled, SOUND_EVENT, soundEnabled } from '@/lib/feel'

function subscribe(onChange: () => void) {
  window.addEventListener(SOUND_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => { window.removeEventListener(SOUND_EVENT, onChange); window.removeEventListener('storage', onChange) }
}

/** 音效和震动的开关。设置存在这台设备的浏览器里。 */
export function SoundSwitch() {
  const on = useSyncExternalStore(subscribe, soundEnabled, () => true)
  return (
    <button type="button" role="switch" aria-checked={on} aria-label="音效和震动" className="switch" data-testid="sound-switch"
      onClick={() => { setSoundEnabled(!on); if (!on) feel.correct(1) }} />
  )
}
