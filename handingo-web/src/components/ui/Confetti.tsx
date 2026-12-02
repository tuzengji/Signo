import type { CSSProperties } from 'react'

/* 彩纸：24 片，从中间炸开再落下去。位置是定好的（不用随机数，服务端和浏览器渲染出来一样）。
 * 放在 position: relative 的容器里。 */
const COLOURS = ['var(--color-butter)', 'var(--color-leaf)', 'var(--color-heart)', 'var(--color-sky)', 'var(--color-lilac)', 'var(--color-peach)']
const PIECES = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2 + (i % 3) * 0.21
  const reach = 90 + ((i * 53) % 110)
  return {
    x: Math.round(Math.cos(angle) * reach * 1.25),
    y: Math.round(Math.sin(angle) * reach - 70),
    turn: (i % 2 ? 1 : -1) * (160 + ((i * 37) % 240)),
    colour: COLOURS[i % COLOURS.length],
    delay: 80 + (i % 6) * 35,
  }
})

export function Confetti() {
  return (
    <div className="confetti" aria-hidden>
      {PIECES.map((piece, i) => (
        <i key={i} style={{ '--x': `${piece.x}px`, '--y': `${piece.y}px`, '--r': `${piece.turn}deg`, '--c': piece.colour, '--d': `${piece.delay}ms` } as CSSProperties} />
      ))}
    </div>
  )
}
