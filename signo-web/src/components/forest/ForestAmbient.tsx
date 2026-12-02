import { Leaf } from './Leaf'

const FLOATING_LEAVES = [
  { left: '8%', delay: '0s', duration: '24s', size: 30, rotate: -18, color: 'var(--color-sage)' },
  { left: '27%', delay: '5s', duration: '28s', size: 22, rotate: 12, color: 'var(--color-hazel)' },
  { left: '51%', delay: '2s', duration: '26s', size: 26, rotate: -8, color: 'var(--color-moss)' },
  { left: '73%', delay: '9s', duration: '30s', size: 24, rotate: 20, color: 'var(--color-sage)' },
  { left: '91%', delay: '4s', duration: '27s', size: 28, rotate: -28, color: 'var(--color-hazel)' },
]

export function ForestAmbient() {
  return (
    <div className="forest-ambient" aria-hidden>
      <svg
        viewBox="0 0 640 190"
        preserveAspectRatio="none"
        className="forest-canopy"
      >
        <path
          d="M0 0 H640 V92 C596 80 558 108 515 89 C468 68 430 112 386 87 C343 63 307 104 263 82 C221 61 184 99 142 82 C96 63 54 94 0 70 Z"
          fill="var(--color-moss)"
          opacity="0.22"
        />
        <path
          d="M0 0 H640 V55 C585 70 547 37 501 58 C456 78 418 42 372 59 C327 76 292 37 248 55 C202 74 165 40 118 59 C76 76 38 57 0 70 Z"
          fill="var(--color-hazel)"
          opacity="0.15"
        />
        <path
          d="M50 40 C72 82 62 116 36 146 M120 34 C143 86 130 122 102 156 M552 34 C532 82 540 119 570 152 M604 42 C588 79 594 112 618 139"
          stroke="var(--color-bark)"
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.18"
        />
      </svg>

      <div className="forest-mist forest-mist-a" />
      <div className="forest-mist forest-mist-b" />

      {FLOATING_LEAVES.map((leaf, index) => (
        <span
          key={index}
          className="floating-leaf"
          style={{
            left: leaf.left,
            animationDelay: leaf.delay,
            animationDuration: leaf.duration,
          }}
        >
          <Leaf
            size={leaf.size}
            rotate={leaf.rotate}
            color={leaf.color}
            className="opacity-55"
          />
        </span>
      ))}
    </div>
  )
}
