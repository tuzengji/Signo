import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'
import { Mascot } from '@/components/forest/Mascot'

export const metadata = { title: '没有找到这一页 · 手语多邻国' }

export default function NotFound() {
  return (
    <div className="quiz-status">
      <Mascot name="squirrel" className="h-28 w-28 bob" />
      <div>
        <h1 className="status-title">没有找到这个页面</h1>
      </div>
      <Link href="/" className={buttonClass('primary')}>回到首页</Link>
    </div>
  )
}
