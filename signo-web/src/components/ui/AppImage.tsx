import Image, { type ImageProps } from 'next/image'
import { withBasePath } from '@/lib/basePath'

export default function AppImage({ src, alt, ...props }: ImageProps) {
  return <Image {...props} alt={alt} src={typeof src === 'string' ? withBasePath(src) : src} />
}
