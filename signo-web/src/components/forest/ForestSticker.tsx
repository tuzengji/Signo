import Image from '@/components/ui/AppImage'
import { cn } from '@/lib/utils'

export type ForestStickerName =
  | 'acorns'
  | 'autumn-bird'
  | 'autumn-badger'
  | 'autumn-fox'
  | 'autumn-hedgehog'
  | 'autumn-mushrooms'
  | 'autumn-chipmunk'
  | 'autumn-owl-leaf'
  | 'autumn-squirrel'
  | 'berries'
  | 'bird'
  | 'butterfly'
  | 'deer'
  | 'fern'
  | 'firefly'
  | 'flower'
  | 'fox'
  | 'frog'
  | 'leaves'
  | 'forest-mix'
  | 'mushrooms'
  | 'pine'
  | 'snail'
  | 'spring-bird'
  | 'spring-bee'
  | 'spring-fox'
  | 'spring-hedgehog'
  | 'spring-owl'
  | 'spring-rabbit'
  | 'spring-snail'
  | 'spring-squirrel'
  | 'squirrel'
  | 'summer-butterfly'
  | 'summer-deer'
  | 'summer-dragonfly'
  | 'summer-fireflies'
  | 'summer-frog'
  | 'summer-ladybug'
  | 'summer-otter'
  | 'summer-turtle'
  | 'winter-bird'
  | 'winter-bird-berries'
  | 'winter-deer'
  | 'winter-fox'
  | 'winter-fox-snow'
  | 'winter-owl'
  | 'winter-pinecone'
  | 'winter-rabbit'
  | 'winter-twig'

const STICKER_SRC: Record<ForestStickerName, string> = {
  acorns: '/forest-assets/stickers/acorns.png',
  'autumn-bird': '/forest-assets/stickers/autumn-bird.png',
  'autumn-badger': '/forest-assets/stickers/autumn-badger.png',
  'autumn-fox': '/forest-assets/stickers/autumn-fox.png',
  'autumn-hedgehog': '/forest-assets/stickers/autumn-hedgehog.png',
  'autumn-mushrooms': '/forest-assets/stickers/autumn-mushrooms.png',
  'autumn-chipmunk': '/forest-assets/stickers/autumn-chipmunk.png',
  'autumn-owl-leaf': '/forest-assets/stickers/autumn-owl-leaf.png',
  'autumn-squirrel': '/forest-assets/stickers/autumn-squirrel.png',
  berries: '/forest-assets/stickers/berries.png',
  bird: '/forest-assets/stickers/bird.png',
  butterfly: '/forest-assets/stickers/butterfly.png',
  deer: '/forest-assets/stickers/deer.png',
  fern: '/forest-assets/stickers/fern.png',
  firefly: '/forest-assets/stickers/firefly.png',
  flower: '/forest-assets/stickers/flower.png',
  fox: '/forest-assets/stickers/fox.png',
  frog: '/forest-assets/stickers/frog.png',
  leaves: '/forest-assets/stickers/leaves.png',
  'forest-mix': '/forest-assets/stickers/forest-mix.png',
  mushrooms: '/forest-assets/stickers/mushrooms.png',
  pine: '/forest-assets/stickers/pine.png',
  snail: '/forest-assets/stickers/snail.png',
  'spring-bird': '/forest-assets/stickers/spring-bird.png',
  'spring-bee': '/forest-assets/stickers/spring-bee.png',
  'spring-fox': '/forest-assets/stickers/spring-fox.png',
  'spring-hedgehog': '/forest-assets/stickers/spring-hedgehog.png',
  'spring-owl': '/forest-assets/stickers/spring-owl.png',
  'spring-rabbit': '/forest-assets/stickers/spring-rabbit.png',
  'spring-snail': '/forest-assets/stickers/spring-snail.png',
  'spring-squirrel': '/forest-assets/stickers/spring-squirrel.png',
  squirrel: '/forest-assets/stickers/squirrel.png',
  'summer-butterfly': '/forest-assets/stickers/summer-butterfly.png',
  'summer-deer': '/forest-assets/stickers/summer-deer.png',
  'summer-dragonfly': '/forest-assets/stickers/summer-dragonfly.png',
  'summer-fireflies': '/forest-assets/stickers/summer-fireflies.png',
  'summer-frog': '/forest-assets/stickers/summer-frog.png',
  'summer-ladybug': '/forest-assets/stickers/summer-ladybug.png',
  'summer-otter': '/forest-assets/stickers/summer-otter.png',
  'summer-turtle': '/forest-assets/stickers/summer-turtle.png',
  'winter-bird': '/forest-assets/stickers/winter-bird.png',
  'winter-bird-berries': '/forest-assets/stickers/winter-bird-berries.png',
  'winter-deer': '/forest-assets/stickers/winter-deer.png',
  'winter-fox': '/forest-assets/stickers/winter-fox.png',
  'winter-fox-snow': '/forest-assets/stickers/winter-fox-snow.png',
  'winter-owl': '/forest-assets/stickers/winter-owl.png',
  'winter-pinecone': '/forest-assets/stickers/winter-pinecone.png',
  'winter-rabbit': '/forest-assets/stickers/winter-rabbit.png',
  'winter-twig': '/forest-assets/stickers/winter-twig.png',
}

export function ForestSticker({
  name,
  className,
  alt = '',
}: {
  name: ForestStickerName
  className?: string
  alt?: string
}) {
  return (
    <Image
      src={STICKER_SRC[name]}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      width={180}
      height={180}
      sizes="96px"
      loading="eager"
      unoptimized
      className={cn('forest-sticker', className)}
      draggable={false}
    />
  )
}
