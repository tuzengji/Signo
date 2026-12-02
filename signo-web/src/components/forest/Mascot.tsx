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

const MASCOT_SRC: Record<MascotName, string> = {
  ant: '/forest-assets/mascots/ant.png',
  firefly: '/forest-assets/mascots/firefly.png',
  squirrel: '/forest-assets/mascots/squirrel.png',
  fox: '/forest-assets/mascots/fox.png',
  owl: '/forest-assets/mascots/owl.png',
  badger: '/forest-assets/mascots/badger.png',
  deer: '/forest-assets/mascots/deer.png',
  koala: '/forest-assets/mascots/owl.png',
  boar: '/forest-assets/mascots/badger.png',
}

type Props = {
  name: MascotName
  className?: string
  color?: string
  title?: string
}

export function Mascot(props: Props) {
  const { name, className, title } = props

  return (
    <Image
      src={MASCOT_SRC[name]}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      width={180}
      height={180}
      sizes="96px"
      loading="eager"
      unoptimized
      className={cn('mascot-image', className)}
      draggable={false}
    />
  )
}
