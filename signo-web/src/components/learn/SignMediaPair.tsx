'use client'

import { useState, type ReactNode } from 'react'
import { withBasePath } from '@/lib/basePath'

function SignVideo({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  const [standard, setStandard] = useState(false)
  const original = src.endsWith('?v=original')
  return <figure className="clip">
    <figcaption className="clip-label">手语演示视频{original && !failed ? standard ? ' · 标准版' : ' · 原片' : ''}</figcaption>
    {failed ? (
      <p role="status" className="notice">暂时无法播放，可继续查看图片。</p>
    ) : (
      <video src={withBasePath(standard ? src.replace('?v=original', '?v=standard') : src)} controls playsInline preload="none"
        onError={() => original && !standard ? setStandard(true) : setFailed(true)}
        aria-label="手语演示视频" data-testid="sign-video" />
    )}
  </figure>
}

export function SignMediaPair({ children, videoUrl }: { children: ReactNode; videoUrl?: string }) {
  if (!videoUrl) return <>{children}</>
  return <div className="media-pair sign-media-pair" data-testid="sign-media-pair">
    <div className="min-w-0">{children}</div>
    <SignVideo key={videoUrl} src={videoUrl} />
  </div>
}
