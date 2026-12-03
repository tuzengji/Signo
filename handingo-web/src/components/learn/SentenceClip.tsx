'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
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
    <div className="clip quiz-sentence-clip">
      <video ref={video} src={withBasePath(src)} aria-label={label} controls playsInline muted preload="metadata"
        onError={() => setMediaError(true)} />
      <div className="btn-row">
        <Button type="button" variant="ink" size="sm" onClick={() => replay(1)}><Riso name="replay" size={18} plain /> 重播</Button>
        <Button type="button" variant="ink" size="sm" onClick={() => replay(0.75)}><Riso name="clock" size={18} plain /> 慢速重播 0.75×</Button>
      </div>
      {mediaError && <p role="status" className="notice">视频暂时无法播放，请重试。</p>}
    </div>
  )
}
