import { cn } from '@/lib/utils'

/* 小图标：每个图标是几笔粗墨线（48 格画布），其中闭合的形状可以填一块颜色。
 * 线条跟着文字颜色走（放在彩色积木上时就是白线），颜色直接铺在线里。组件名沿用早先套印风格时的 Riso。 */

const INK = {
  leaf: 'var(--color-leaf)',
  heart: 'var(--color-heart)',
  butter: 'var(--color-butter)',
  peach: 'var(--color-peach)',
  sky: 'var(--color-sky)',
  lilac: 'var(--color-lilac)',
  sage: 'var(--color-sage)',
  soft: 'var(--color-sage-soft)',
  palm: 'var(--color-palm)',
} as const

type Shape = [d: string, colour?: keyof typeof INK]

const ring = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`

const ICONS = {
  leaf: [['M10 38C8 22 18 9 39 8C40 27 30 39 10 38Z', 'leaf'], ['M10 38C18 30 26 22 33 15']],
  sprout: [['M24 28C14 28 10 22 9 15C17 15 23 19 24 28Z', 'leaf'], ['M24 24C24 15 30 9 39 9C39 17 34 23 24 24Z', 'leaf'], ['M24 42V24']],
  flame: [
    ['M24 43C14 43 9 36 11 28C12 23 16 21 17 16C21 18 22 21 22 24C25 19 25 12 23 6C33 11 39 21 38 31C37 38 32 43 24 43Z', 'peach'],
    ['M24 43C20 43 18 40 19 36C20 33 23 32 24 28C27 31 29 34 29 37C29 40 27 43 24 43Z', 'butter'],
  ],
  star: [['M24 6L29.2 17.6L41.8 19L32.4 27.4L35 39.8L24 33.4L13 39.8L15.6 27.4L6.2 19L18.8 17.6Z', 'butter']],
  heart: [['M24 40C17 35 7 28 7 18C7 9 17 6 24 15C31 6 41 9 41 18C41 28 31 35 24 40Z', 'heart']],
  lock: [
    ['M13 22H35C36.7 22 38 23.3 38 25V38C38 39.7 36.7 41 35 41H13C11.3 41 10 39.7 10 38V25C10 23.3 11.3 22 13 22Z', 'soft'],
    ['M16 22V16C16 11 19.5 8 24 8C28.5 8 32 11 32 16V22'], ['M24 29V34'],
  ],
  check: [['M9 25L20 36L40 12']],
  cross: [['M12 12L36 36M36 12L12 36']],
  book: [['M24 12C19 8 12 8 7 10V38C12 36 19 36 24 40C29 36 36 36 41 38V10C36 8 29 8 24 12Z', 'sky'], ['M24 12V40']],
  notebook: [
    ['M12 7H34C36.2 7 38 8.8 38 11V37C38 39.2 36.2 41 34 41H12Z', 'butter'],
    ['M19 17H31M19 24H31'], ['M8 14H15M8 24H15M8 34H15'],
  ],
  trophy: [
    ['M15 8H33V20C33 26 29 30 24 30C19 30 15 26 15 20Z', 'butter'],
    ['M15 12H9C9 18 11 21 15 22M33 12H39C39 18 37 21 33 22'], ['M24 30V36M19 36H29M16 41H32'],
  ],
  user: [[ring(24, 16, 8), 'peach'], ['M8 42C8 33 15 28 24 28C33 28 40 33 40 42Z', 'sage']],
  users: [
    [ring(17, 16, 6.5), 'peach'], ['M5 41C5 32 10 27 17 27C24 27 29 32 29 41Z', 'sage'],
    [ring(33, 19, 5), 'sky'], ['M32 29C39 28 43 33 43 41H34'],
  ],
  search: [[ring(21, 21, 12), 'sky'], ['M30 30L41 41']],
  play: [['M16 10L38 24L16 38Z', 'leaf']],
  replay: [['M38 24A14 14 0 1 1 33 13.2'], ['M34 5V14H25']],
  arrowRight: [['M8 24H38M27 13L39 24L27 35']],
  arrowLeft: [['M40 24H10M21 13L9 24L21 35']],
  chevronDown: [['M12 18L24 30L36 18']],
  scroll: [
    ['M12 8H32C35 8 37 10 37 13V40H17C14 40 12 38 12 35Z', 'palm'],
    ['M19 17H30M19 24H30M19 31H26'], ['M12 14C12 10 8 8 6.5 10.500C5 13 8 15 12 14.500'],
  ],
  chat: [
    ['M8 12C8 9.8 9.8 8 12 8H36C38.2 8 40 9.8 40 12V28C40 30.2 38.2 32 36 32H22L13 40V32H12C9.8 32 8 30.2 8 28Z', 'sky'],
    ['M16 17H32M16 24H27'],
  ],
  gift: [
    ['M9 20H39V40H9Z', 'heart'], ['M6 13H42V20H6Z', 'butter'], ['M24 13V40'],
    ['M24 13C20 6 13 7 15 11C16 13 20 13 24 13C28 13 32 13 33 11C35 7 28 6 24 13Z'],
  ],
  medal: [
    ['M16 6L21 20M32 6L27 20'], [ring(24, 30, 11), 'butter'],
    ['M24 23.500L26 28L31 28.600L27.300 32L28.300 36.800L24 34.300L19.700 36.800L20.700 32L17 28.600L22 28Z'],
  ],
  plus: [['M24 10V38M10 24H38']],
  chest: [
    ['M8 22H40V37C40 39.2 38.2 41 36 41H12C9.8 41 8 39.2 8 37Z', 'butter'],
    ['M12 9H36C38.2 9 40 10.8 40 13V22H8V13C8 10.8 9.8 9 12 9Z', 'peach'],
    ['M20 18H28V27H20Z', 'soft'],
  ],
  chestOpen: [
    ['M8 24H40V37C40 39.2 38.2 41 36 41H12C9.8 41 8 39.2 8 37Z', 'butter'],
    ['M10 24L14 11H34L38 24Z', 'peach'],
    ['M24 3V7M13 5L15 8M35 5L33 8'],
  ],
  sound: [['M7 19H15L24 11V37L15 29H7Z', 'sky'], ['M30 18C33 21 33 27 30 30M35 13C41 19 41 29 35 35']],
  soundOff: [['M7 19H15L24 11V37L15 29H7Z', 'soft'], ['M31 19L41 29M41 19L31 29']],
  pencil: [['M9 39L11 30L31 10L38 17L18 37Z', 'butter'], ['M27 14L34 21']],
  logout: [['M20 8H12C10 8 8 10 8 12V36C8 38 10 40 12 40H20'], ['M18 24H40M31 15L40 24L31 33']],
  video: [
    ['M10 12H28C29.700 12 31 13.300 31 15V33C31 34.700 29.700 36 28 36H10C8.300 36 7 34.700 7 33V15C7 13.300 8.300 12 10 12Z', 'sky'],
    ['M31 20L41 14V34L31 28Z', 'sky'],
  ],
  clock: [[ring(24, 24, 16), 'butter'], ['M24 14V24L31 29']],
  bolt: [['M27 5L11 27H22L19 43L37 20H26Z', 'butter']],
  crown: [['M8 36L6 14L17 24L24 9L31 24L42 14L40 36Z', 'butter'], ['M10 41H38']],
  bulb: [['M24 6C16.800 6 11 11.800 11 19C11 24 14 27.500 17 30V35H31V30C34 27.500 37 24 37 19C37 11.800 31.200 6 24 6Z', 'butter'], ['M19 41H29']],
  bookmark: [['M13 7H35V41L24 33L13 41Z', 'heart']],
  hands: [
    ['M6 30C10 26 14 26 18 28L24 31H31C33 31 34 32.500 33.500 34L41 28C43.500 26 46 29 44 31.500L33 40C30 42 26 42 22 41L6 37Z', 'palm'],
    ['M24 22C20 19 15 16 15 11.500C15 7.500 20 6 24 10.500C28 6 33 7.500 33 11.500C33 16 28 19 24 22Z', 'heart'],
  ],
  home: [['M7 22L24 8L41 22V39C41 40.100 40.100 41 39 41H9C7.900 41 7 40.100 7 39Z', 'palm'], ['M19 41V29H29V41']],
  flag: [['M12 8H36L30 16L36 24H12Z', 'heart'], ['M12 6V42']],
  twig: [
    ['M21 29C14 29 10 25 10 18C17 18 21 22 21 29Z', 'leaf'], ['M27 23C34 24 38 29 37 35C31 35 27 30 27 23Z', 'leaf'],
    ['M33 17C31 11 34 7 40 6C42 12 39 16 33 17Z', 'leaf'], ['M9 41C18 33 27 23 36 13'],
  ],
  tree: [
    ['M24 5C33 5 40 11 40 19C40 27 33 32 24 32C15 32 8 27 8 19C8 11 15 5 24 5Z', 'leaf'],
    ['M24 20V43M24 27L30 22M24 24L19 20'], ['M16 43H32'],
  ],
  expand: [['M8 18V8H18M30 8H40V18M40 30V40H30M18 40H8V30']],
  external: [['M20 10H10V38H38V28'], ['M26 8H40V22M40 8L22 26']],
  eye: [['M4 24C9 14 16 10 24 10C32 10 39 14 44 24C39 34 32 38 24 38C16 38 9 34 4 24Z', 'soft'], [ring(24, 24, 6), 'sky']],
} satisfies Record<string, Shape[]>

export type RisoName = keyof typeof ICONS

type Props = {
  name: RisoName
  /** 显示尺寸（px） */
  size?: number
  className?: string
  /** 不印颜色，只留线条 */
  plain?: boolean
  title?: string
}

export function Riso({ name, size = 24, className, plain = false, title }: Props) {
  const shapes: Shape[] = ICONS[name]
  const line = (size >= 56 ? 3.2 : size >= 30 ? 2.7 : size >= 20 ? 2.4 : 2.1) * 48 / size
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={cn('riso', className)} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {!plain && (
        <g className="riso-colour">
          {shapes.map(([d, colour], i) => colour ? <path key={i} d={d} fill={INK[colour]} /> : null)}
        </g>
      )}
      <g className="riso-line" strokeWidth={line.toFixed(2)}>
        {shapes.map(([d], i) => <path key={i} d={d} />)}
      </g>
    </svg>
  )
}

/** 手语多林国的标识：以手予爱的那只手，掌心上方托着一片叶子。 */
export function BrandMark({ size = 40, className }: { size?: number; className?: string }) {
  const hand = 'M56 159C75 145 84 143 97 148C108 154 119 162 131 167H165C171 167 176 170 178 175L205 154C213 147 224 155 219 165C216 172 199 185 188 194L151 219C138 227 124 226 109 221C91 217 73 211 56 205Z'
  const leaf = 'M100 124C92 86 116 52 170 46C176 92 152 126 100 124Z'
  const sleeve = 'M32 151H60V217H32Z'
  return (
    <svg viewBox="0 12 256 232" width={size} height={size * 232 / 256} className={cn('riso', className)} aria-hidden>
      <g className="riso-colour">
        <path d={leaf} fill="var(--color-leaf)" />
        <path d={hand} fill="var(--color-palm)" />
        <path d={sleeve} fill="var(--color-butter)" />
      </g>
      <g className="riso-line" strokeWidth={size >= 56 ? 10 : 13}>
        <path d={leaf} />
        <path d="M100 124C120 104 140 84 156 66" />
        <path d={hand} />
        <path d="M127 191H165C176 191 182 180 176 172" />
        <path d={sleeve} />
      </g>
    </svg>
  )
}

/** 一笔手画的横线，放在 position: relative 的元素里。 */
export function Scribble({ className, draw = false }: { className?: string; draw?: boolean }) {
  return (
    <svg className={cn('scribble', draw && 'scribble--draw', className)} viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden>
      <path d="M2 7.600C24 3.200 43 9.800 66 6.400C91 2.800 108 9.600 134 6C157 2.900 176 8.600 198 4.800L198.400 7.600C176 11.400 157 5.900 134.400 9C108 12.600 91 5.800 66.400 9.400C43 12.800 24 6.200 2.400 10.400Z" />
    </svg>
  )
}
