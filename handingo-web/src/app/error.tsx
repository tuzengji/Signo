'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { Button, buttonClass } from '@/components/ui/button'
import { Mascot } from '@/components/forest/Mascot'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="quiz-status" role="alert">
      <Mascot name="koala" className="h-28 w-28" />
      <div>
        <h1 className="status-title">这一页没能打开</h1>
      </div>
      <div className="btn-row justify-center">
        <Button onClick={reset}>再试一次</Button>
        <Link href="/" className={buttonClass('ink')}>回到首页</Link>
      </div>
    </div>
  )
}
