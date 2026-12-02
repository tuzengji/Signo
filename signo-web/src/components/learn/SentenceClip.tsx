'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { withBasePath } from '@/lib/basePath'

export function SentenceClip({ src, label = '短句手语视频' }: { src: string; label?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [mediaError, setMediaError] = useState(false)

  function replay(speed: number) {
    const clip = video.current
    if (!clip) return
    setMediaError(false)
    if (clip.error) clip.load()
    clip.playbackRate = speed
    clip.currentTime = 0
    void clip.play().catch((error: DOMException) => { if (error.name !== 'AbortError') setMediaError(true) })
  }

  return (
    <div className="quiz-sentence-clip space-y-2">
      <video ref={video} src={withBasePath(src)} aria-label={label} controls playsInline muted preload="metadata"
        className="aspect-video w-full rounded-xl bg-black object-contain" onError={() => setMediaError(true)} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ink" size="sm" onClick={() => replay(1)}>重播</Button>
        <Button type="button" variant="ink" size="sm" onClick={() => replay(0.75)}>慢速重播 0.75×</Button>
      </div>
      {mediaError && <p role="status" className="text-sm text-bark">视频暂时无法播放，请重试。</p>}
    </div>
  )
}
