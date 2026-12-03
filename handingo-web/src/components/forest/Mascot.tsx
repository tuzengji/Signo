import Image from '@/components/ui/AppImage'
import { cn } from '@/lib/utils'

export type MascotName =
  | 'ant'
  | 'firefly'
  | 'squirrel'
  | 'fox'
  | 'owl'
  | 'badger'
  | 'deer'
  | 'koala'
  | 'boar'

export const TIER_MASCOT: Record<number, MascotName> = {
  1: 'ant',
  2: 'firefly',
  3: 'squirrel',
  4: 'fox',
  5: 'owl',
  6: 'badger',
  7: 'deer',
}

export const MASCOT_LABEL: Record<MascotName, string> = {
  ant: '小蚂蚁',
  firefly: '萤火虫',
  squirrel: '小松鼠',
  fox: '狐狸',
  owl: '猫头鹰',
  badger: '小獾',
  deer: '麋鹿',
  koala: '猫头鹰',
  boar: '小獾',
}

const PICTURE: Record<MascotName, string> = {
  ant: 'ant', firefly: 'firefly', squirrel: 'squirrel', fox: 'fox', owl: 'owl', badger: 'badger', deer: 'deer', koala: 'owl', boar: 'badger',
}

/* 小动物是像素画（scripts/build-mascots.py 画的，32×32 格），身后垫一块圆形的浅色 */
const PLATE: Record<MascotName, string> = {
  ant: 'var(--color-peach)', firefly: 'var(--color-butter)', squirrel: 'var(--color-peach)', fox: 'var(--color-leaf)',
  owl: 'var(--color-sky)', badger: 'var(--color-sage)', deer: 'var(--color-lilac)', koala: 'var(--color-sky)', boar: 'var(--color-sage)',
}

type Props = {
  name: MascotName
  /** 用 h-*、w-* 指定大小 */
  className?: string
  title?: string
  /** 不垫色块（用在很小的头像上） */
  bare?: boolean
}

export function Mascot({ name, className, title, bare = false }: Props) {
  return (
    <span className={cn('mascot', bare && 'mascot--bare', className)} style={{ ['--plate' as string]: PLATE[name] }}>
      <Image
        src={`/art/mascots/${PICTURE[name]}.svg`}
        alt={title ?? ''}
        aria-hidden={title ? undefined : true}
        width={160}
        height={160}
        sizes="96px"
        unoptimized
        draggable={false}
      />
    </span>
  )
}
