import { cn } from '@/lib/utils'

type OrnamentProps = {
  className?: string
  mirror?: boolean
}

function mirrorStyle(mirror?: boolean) {
  return mirror ? { transform: 'scaleX(-1)' } : undefined
}

export function BerrySprig({ className, mirror = false }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 92 82"
      className={cn('forest-ornament', className)}
      style={mirrorStyle(mirror)}
      aria-hidden
    >
      <path
        d="M18 70 C26 55, 32 42, 37 24 M38 41 C50 35, 61 25, 70 11 M35 47 C24 43, 17 34, 13 23"
        stroke="var(--color-moss)"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M40 25 C29 17, 24 20, 20 31 C31 32, 37 29, 40 25 Z" fill="var(--color-sage)" stroke="var(--color-bark)" strokeWidth="1.1" />
      <path d="M51 33 C47 20, 52 15, 65 15 C62 28, 57 33, 51 33 Z" fill="var(--color-hazel)" stroke="var(--color-bark)" strokeWidth="1.1" />
      <path d="M23 43 C13 37, 9 40, 7 50 C17 51, 22 48, 23 43 Z" fill="var(--color-moss)" stroke="var(--color-bark)" strokeWidth="1.1" />
      <g fill="#9b3232" stroke="var(--color-bark)" strokeWidth="1.15">
        <circle cx="63" cy="44" r="7.2" />
        <circle cx="76" cy="39" r="7.8" />
        <circle cx="72" cy="56" r="8.4" />
      </g>
      <g fill="var(--color-cream)" opacity="0.58">
        <ellipse cx="60.5" cy="41.5" rx="1.8" ry="1.1" transform="rotate(-28 60.5 41.5)" />
        <ellipse cx="73.4" cy="36.2" rx="2" ry="1.2" transform="rotate(-28 73.4 36.2)" />
        <ellipse cx="68.7" cy="52.6" rx="2.1" ry="1.3" transform="rotate(-28 68.7 52.6)" />
      </g>
    </svg>
  )
}

export function TinyBird({ className, mirror = false }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 92 68"
      className={cn('forest-ornament', className)}
      style={mirrorStyle(mirror)}
      aria-hidden
    >
      <path d="M12 52 C28 48, 48 50, 78 43" stroke="var(--color-moss)" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M29 32 C33 22, 46 19, 56 27 C65 34, 62 48, 48 51 C34 54, 24 44, 29 32 Z" fill="var(--color-hazel)" stroke="var(--color-bark)" strokeWidth="1.45" />
      <path d="M40 35 C46 30, 54 30, 59 36 C54 42, 45 43, 40 35 Z" fill="var(--color-cream)" opacity="0.42" />
      <path d="M57 29 C61 25, 66 25, 69 29 C65 32, 61 32, 57 29 Z" fill="var(--color-moss)" stroke="var(--color-bark)" strokeWidth="1.1" />
      <circle cx="53" cy="29" r="1.5" fill="var(--color-ink)" />
      <path d="M42 50 L40 56 M48 50 L50 56" stroke="var(--color-bark)" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M35 27 C31 24, 28 20, 28 15 C34 17, 38 21, 40 27" fill="var(--color-sage)" stroke="var(--color-bark)" strokeWidth="1.1" />
    </svg>
  )
}

export function MushroomGrove({ className, mirror = false }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 128 86"
      className={cn('forest-ornament', className)}
      style={mirrorStyle(mirror)}
      aria-hidden
    >
      <path d="M10 74 C33 66, 62 72, 118 66" stroke="var(--color-moss)" strokeWidth="5" strokeLinecap="round" opacity="0.42" />
      <g transform="translate(15 20)">
        <path d="M18 33 C17 43, 15 52, 14 61 H33 C31 52, 30 43, 29 33 Z" fill="var(--color-cream)" stroke="var(--color-bark)" strokeWidth="1.25" />
        <path d="M3 30 C5 11, 43 10, 46 30 C42 38, 8 39, 3 30 Z" fill="#a3402c" stroke="var(--color-bark)" strokeWidth="1.35" strokeLinejoin="round" />
        <circle cx="16" cy="24" r="2.4" fill="var(--color-cream)" />
        <circle cx="28" cy="18" r="3" fill="var(--color-cream)" />
        <circle cx="36" cy="28" r="2" fill="var(--color-cream)" />
        <path d="M9 34 C18 38, 32 38, 41 34" stroke="var(--color-bark)" strokeWidth="0.8" fill="none" opacity="0.35" />
      </g>
      <g transform="translate(59 8)">
        <path d="M18 42 C17 53, 15 62, 14 73 H33 C31 62, 30 53, 29 42 Z" fill="var(--color-cream)" stroke="var(--color-bark)" strokeWidth="1.25" />
        <path d="M2 38 C5 14, 47 14, 50 38 C45 46, 8 47, 2 38 Z" fill="#d4a548" stroke="var(--color-bark)" strokeWidth="1.35" strokeLinejoin="round" />
        <path d="M11 42 C21 47, 33 46, 43 42" stroke="var(--color-bark)" strokeWidth="0.8" fill="none" opacity="0.35" />
      </g>
      <g transform="translate(91 31)">
        <path d="M13 25 C12 33, 11 40, 10 47 H25 C24 40, 23 33, 22 25 Z" fill="var(--color-cream)" stroke="var(--color-bark)" strokeWidth="1.05" />
        <path d="M1 23 C3 9, 32 8, 34 23 C30 29, 6 30, 1 23 Z" fill="#b7573f" stroke="var(--color-bark)" strokeWidth="1.1" strokeLinejoin="round" />
        <circle cx="13" cy="18" r="2" fill="var(--color-cream)" />
        <circle cx="23" cy="15" r="2.3" fill="var(--color-cream)" />
      </g>
    </svg>
  )
}

export function AcornPair({ className, mirror = false }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 86 70"
      className={cn('forest-ornament', className)}
      style={mirrorStyle(mirror)}
      aria-hidden
    >
      <path d="M19 22 C27 9, 47 9, 55 23" stroke="var(--color-moss)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M25 25 C27 19, 43 19, 46 25 C44 33, 38 40, 35 50 C30 42, 24 33, 25 25 Z" fill="#b98950" stroke="var(--color-bark)" strokeWidth="1.25" />
      <path d="M23 25 C27 16, 43 16, 47 25 C40 27, 31 27, 23 25 Z" fill="#6f5a3f" stroke="var(--color-bark)" strokeWidth="1.1" />
      <path d="M44 34 C46 28, 60 27, 64 33 C62 41, 57 48, 55 58 C49 51, 43 42, 44 34 Z" fill="#c29659" stroke="var(--color-bark)" strokeWidth="1.2" />
      <path d="M42 34 C46 25, 61 25, 65 33 C59 36, 49 36, 42 34 Z" fill="#6f5a3f" stroke="var(--color-bark)" strokeWidth="1.05" />
      <path d="M28 23 C33 25, 39 25, 45 23 M47 32 C52 34, 58 34, 64 32" stroke="var(--color-cream)" strokeWidth="0.9" strokeLinecap="round" opacity="0.35" />
      <path d="M20 19 C10 12, 8 19, 14 27 C20 28, 23 24, 20 19 Z" fill="var(--color-sage)" stroke="var(--color-bark)" strokeWidth="1" />
    </svg>
  )
}

export function Butterfly({ className, mirror = false }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 74 58"
      className={cn('forest-ornament', className)}
      style={mirrorStyle(mirror)}
      aria-hidden
    >
      <path d="M37 21 C27 4, 10 9, 14 25 C17 36, 30 34, 37 25 Z" fill="var(--color-firefly)" stroke="var(--color-bark)" strokeWidth="1.1" opacity="0.78" />
      <path d="M37 21 C47 4, 64 9, 60 25 C57 36, 44 34, 37 25 Z" fill="var(--color-sage)" stroke="var(--color-bark)" strokeWidth="1.1" opacity="0.82" />
      <path d="M37 27 C28 35, 20 46, 31 50 C37 52, 39 37, 37 27 Z" fill="var(--color-hazel)" stroke="var(--color-bark)" strokeWidth="1.1" opacity="0.78" />
      <path d="M37 27 C46 35, 54 46, 43 50 C37 52, 35 37, 37 27 Z" fill="var(--color-mist)" stroke="var(--color-bark)" strokeWidth="1.1" opacity="0.78" />
      <path d="M37 18 L37 42" stroke="var(--color-bark)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M35 17 C32 12, 27 11, 24 13 M39 17 C42 12, 47 11, 50 13" stroke="var(--color-bark)" strokeWidth="1.1" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export function PawTrail({ className, mirror = false }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 112 74"
      className={cn('forest-ornament', className)}
      style={mirrorStyle(mirror)}
      aria-hidden
    >
      <Paw x={18} y={43} rotate={-18} opacity={0.52} />
      <Paw x={44} y={24} rotate={14} opacity={0.44} />
      <Paw x={72} y={42} rotate={-12} opacity={0.5} />
      <Paw x={96} y={22} rotate={16} opacity={0.36} />
    </svg>
  )
}

function Paw({
  x, y, rotate, opacity,
}: {
  x: number
  y: number
  rotate: number
  opacity: number
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`} fill="var(--color-bark)" opacity={opacity}>
      <ellipse cx="0" cy="7" rx="6" ry="5" />
      <circle cx="-7" cy="0" r="3" />
      <circle cx="-1.5" cy="-3" r="3" />
      <circle cx="5" cy="-1" r="3" />
    </g>
  )
}
