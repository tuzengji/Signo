import type { CSSProperties } from 'react'
import Image from '@/components/ui/AppImage'
import { cn } from '@/lib/utils'
import { avatarInfo } from '@/lib/profile/avatars'

/** 一个人的头像：像素小猫，身后垫一块错开的套印色。avatar 传库里存的值，认不出来就用默认的橘猫。 */
export function Avatar({ avatar, className, title }: {
  avatar: string | null | undefined
  /** 用 h-*、w-* 指定大小 */
  className?: string
  title?: string
}) {
  const info = avatarInfo(avatar)
  return (
    <span className={cn('avatar', className)} style={{ '--plate': info.plate } as CSSProperties} data-avatar={info.key}>
      <Image src={`/art/avatars/cat-${info.key}.svg`} alt={title ?? ''} aria-hidden={title ? undefined : true}
        width={64} height={64} unoptimized draggable={false} />
    </span>
  )
}
