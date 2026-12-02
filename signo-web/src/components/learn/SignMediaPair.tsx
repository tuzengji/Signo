'use client'

import { useState, type ReactNode } from 'react'
import { withBasePath } from '@/lib/basePath'

function SignVideo({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  const [standard, setStandard] = useState(false)
  const original = src.endsWith('?v=original')
  return <figure className="m-0 flex min-w-0 flex-col gap-1">
    <figcaption className="text-[11px] font-medium text-moss">手语演示视频{original && !failed ? standard ? ' · 标准版' : ' · 原片' : ''}</figcaption>
    {failed ? (
      <p role="status" className="rounded-xl border border-bark/15 p-3 text-[12px] text-bark/65">暂时无法播放，可继续查看图片。</p>
    ) : (
      <video src={withBasePath(standard ? src.replace('?v=original', '?v=standard') : src)} controls playsInline preload="none"
        onError={() => original && !standard ? setStandard(true) : setFailed(true)}
        className="min-h-32 w-full flex-1 rounded-xl bg-black object-contain" aria-label="手语演示视频" data-testid="sign-video" />
    )}
  </figure>
}

export function SignMediaPair({ children, videoUrl }: { children: ReactNode; videoUrl?: string }) {
  if (!videoUrl) return <>{children}</>
  return <div className="sign-media-pair grid w-full min-w-0 items-stretch gap-3 min-[420px]:grid-cols-2" data-testid="sign-media-pair">
    <div className="min-w-0">{children}</div>
    <SignVideo key={videoUrl} src={videoUrl} />
  </div>
}
