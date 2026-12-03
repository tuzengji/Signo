import Link from 'next/link'
import { redirect } from 'next/navigation'
import Image from '@/components/ui/AppImage'
import { getSessionUser } from '@/lib/auth/session'
import { getMistakeBook } from '@/lib/mistakeBook/service'
import { buttonClass } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { BookSwitch } from '@/components/nav/BookSwitch'
import { Mascot } from '@/components/forest/Mascot'
import { MistakeRemove } from '@/components/learn/MistakeToggle'

const KIND = { 'sign2word': '看图选词', 'word2sign': '看词选图', 'sentence-meaning': '句子' } as const

export default async function MistakesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const query = await searchParams
  const book = await getMistakeBook(user.id, { page: Number(typeof query.page === 'string' ? query.page : 1) })

  return (
    <div className="stack-lg">
      <h1 className="sr-only">错题本</h1>
      <div className="lookup">
        <div className="lookup-side stack">
          <BookSwitch current="mistakes" />
          {book.total > 0 && (
            <Link href="/review?mode=book" className={buttonClass('primary', 'md', 'btn--block')} data-testid="mistakes-practice">
              <Riso name="play" size={18} plain /> 练一组
            </Link>
          )}
        </div>
        <div className="lookup-main stack">
          {book.total === 0 ? (
            <div className="empty stack" data-testid="mistakes-empty">
              <Mascot name="squirrel" className="h-24 w-24 bob" />
              <p>答题时点「加入错题本」，题目就收在这里。</p>
              <Link href="/" className={buttonClass('primary', 'md', 'mx-auto')}>去答题</Link>
            </div>
          ) : (
            <>
              <p className="lookup-bar" data-testid="mistakes-count"><span>共 <span className="num">{book.total}</span> 题</span></p>
          <ul className="list list--pair" data-testid="mistakes-list">
            {book.items.map((item) => (
              <li key={item.questionId} className="card card--tight word" data-testid="mistake-item">
                {item.image ? (
                  <Link href={item.signId ? `/dictionary/${item.signId}` : `/review?questionId=${encodeURIComponent(item.questionId)}`} className="word-thumb sign-frame">
                    <Image src={item.image} alt={item.label} fill unoptimized sizes="104px" />
                  </Link>
                ) : (
                  <Link href={`/review?questionId=${encodeURIComponent(item.questionId)}`} className="word-thumb word-thumb--clip" aria-label="看这句手语">
                    <Riso name="video" size={34} />
                  </Link>
                )}
                <div className="word-body">
                  <p className="word-name">{item.label}</p>
                  <p className="word-tags"><span className="tag">{item.unitTitle}</span><span className="tag">{KIND[item.type]}</span></p>
                  <div className="word-actions">
                    <Link href={`/review?questionId=${encodeURIComponent(item.questionId)}`} className="text-link" data-testid="mistake-retry">
                      再练一次 <Riso name="arrowRight" size={16} plain />
                    </Link>
                    <MistakeRemove questionId={item.questionId} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {book.pages > 1 && (
            <nav aria-label="错题本翻页" className="pager">
              {book.page > 1 ? <Link href={`/mistakes?page=${book.page - 1}`} className="text-link"><Riso name="arrowLeft" size={16} plain /> 上一页</Link> : <span className="pager-off">上一页</span>}
              <span className="num">{book.page} / {book.pages}</span>
              {book.page < book.pages ? <Link href={`/mistakes?page=${book.page + 1}`} className="text-link">下一页 <Riso name="arrowRight" size={16} plain /></Link> : <span className="pager-off">下一页</span>}
            </nav>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
