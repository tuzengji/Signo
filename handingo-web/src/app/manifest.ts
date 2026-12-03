import type { MetadataRoute } from 'next'
import { withBasePath } from '@/lib/basePath'

/** 手机上「添加到桌面」：有自己的名字和图标，打开时不带浏览器的地址栏。 */
export default function manifest(): MetadataRoute.Manifest {
  const icon = (size: number, purpose: 'any' | 'maskable') => ({
    src: withBasePath(`/art/app-${size}.png`), sizes: `${size}x${size}`, type: 'image/png', purpose,
  })
  return {
    name: '手语多邻国',
    short_name: '手语多邻国',
    description: '每天几分钟，一关一关学手语。',
    lang: 'zh-CN',
    start_url: withBasePath('/'),
    scope: withBasePath('/'),
    display: 'standalone',
    background_color: '#fffdf8',
    theme_color: '#fffdf8',
    icons: [icon(192, 'any'), icon(512, 'any'), icon(192, 'maskable'), icon(512, 'maskable')],
  }
}
