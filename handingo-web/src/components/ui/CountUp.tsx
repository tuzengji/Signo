'use client'

import { useEffect, useState } from 'react'

/** 数字从 from 跳到 to。系统开启「减少动态效果」时直接显示结果。 */
export function CountUp({ to, from = 0, delay = 0, duration = 800 }: { to: number; from?: number; delay?: number; duration?: number }) {
  const [value, setValue] = useState(from)
  useEffect(() => {
    let frame = 0
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const started = performance.now() + (still ? 0 : delay)
    const step = (now: number) => {
      const t = still ? 1 : Math.min(1, Math.max(0, (now - started) / duration))
      setValue(Math.round(from + (to - from) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [to, from, delay, duration])
  return <>{value}</>
}
