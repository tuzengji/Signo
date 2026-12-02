import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'
import { Mascot } from '@/components/forest/Mascot'

export const metadata = { title: '没有找到这一页 · 手诺' }

export default function NotFound() {
  return (
    <div className="quiz-status">
      <Mascot name="squirrel" className="h-28 w-28 bob" />
      <div>
        <h1 className="status-title">这条小路还没有修到这里</h1>
        <p className="small muted mt-2">地址可能写错了，或者这一页已经搬走。</p>
      </div>
      <Link href="/" className={buttonClass('primary')}>回到森林</Link>
    </div>
  )
}
