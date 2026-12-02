import Link from 'next/link'
import { withBasePath } from '@/lib/basePath'
import Image from '@/components/ui/AppImage'
import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth/session'
import { getWordbook } from '@/lib/vocabulary/service'
import { getLessonTree } from '@/lib/curriculum/service'
import { Button } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { PageHead } from '@/components/ui/blocks'

const dateLabel = (date: Date | null) => date ? date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '暂无'

export default async function WordbookPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const query = await searchParams
  const scalar = (key: string) => typeof query[key] === 'string' ? query[key] as string : ''
  const unitId = scalar('unitId')
  const [book, tree] = await Promise.all([
    getWordbook(user.id, { tab: scalar('tab'), sort: scalar('sort'), q: scalar('q'), unitId: unitId || undefined, page: Number(scalar('page') || 1) }),
    getLessonTree(),
  ])
  const href = (overrides: Record<string, string>) => `/wordbook?${new URLSearchParams({ tab: book.tab, sort: book.sort, q: book.q, unitId, ...overrides })}`
  return <div className="stack-lg">
    <PageHead title="词语本" />
    <div className="lookup">
      <div className="lookup-side stack">
        <nav aria-label="词语本分类" className="seg">
          {([['mistakes', '错题本', book.mistakes], ['learned', '已学本', book.learned]] as const).map(([tab, label, count]) =>
            <Link key={tab} href={href({ tab, sort: 'time', page: '1' })} aria-current={book.tab === tab ? 'page' : undefined} className="seg-item">
              {label} <span className="num">{count}</span>
            </Link>)}
        </nav>
        <form key={`${book.tab}:${book.sort}:${book.q}:${unitId}`} action={withBasePath('/wordbook')} className="stack" style={{ gap: 14 }}>
          <input type="hidden" name="tab" value={book.tab} />
          <label className="field"><span className="field-label">查找词语</span>
            <input name="q" defaultValue={book.q} maxLength={80} placeholder="输入词语或同义词" className="input" />
          </label>
          <div className="options options--2">
            <label className="field"><span className="field-label">章节</span>
              <select name="unitId" defaultValue={unitId} className="select">
                <option value="">全部章节</option>{tree.map(({ unit }) => <option key={unit.id} value={unit.id}>{unit.title}</option>)}
              </select></label>
            <label className="field"><span className="field-label">排序</span>
              <select name="sort" defaultValue={book.sort} className="select">
                <option value="time">{book.tab === 'mistakes' ? '最近答错在前' : '最近学到在前'}</option>
                {book.tab === 'mistakes' ? <option value="frequency">错频从高到低</option> : <option value="alpha">首字母 A—Z</option>}
              </select></label>
          </div>
          <Button type="submit" className="btn--block"><Riso name="search" size={18} plain /> 查看词语</Button>
        </form>
      </div>
      <div className="lookup-main stack">
        <div className="lookup-bar"><span>共 <span className="num">{book.total}</span> 个词语</span>
          <Link className="text-link" href={`/review?${new URLSearchParams({ ...(unitId ? { unitId } : {}), mode: book.tab === 'mistakes' ? 'mistakes' : 'learned' })}`}>复习一组 <Riso name="arrowRight" size={16} plain /></Link></div>
        {book.items.length ? <ul className="list" data-testid="wordbook-list">
          {book.items.map((word) => <li key={word.signId} className="card card--tight word">
            <Link href={`/dictionary/${word.signId}`} className="word-thumb sign-frame">
              <Image src={`/api/signs/image/${word.signId}`} alt={word.label} fill unoptimized sizes="96px" /></Link>
            <div className="word-body">
              <p className="word-name"><span className="latin muted">{word.initial}</span><Link href={`/dictionary/${word.signId}`}>{word.label}</Link></p>
              <p className="small muted">{book.tab === 'mistakes' ? <>答错 <span className="num">{word.wrongCount}</span> 次 · <span className={word.needsReview ? 'tag tag--heart' : 'tag tag--leaf'}>{word.needsReview ? '待巩固' : '已复习'}</span></> : `首次答对 ${dateLabel(word.firstLearnedAt)}`}</p>
              <div className="word-actions"><Link href={`/dictionary/${word.signId}`} className="text-link">查看动作说明</Link>
                <Link href={`/review?${new URLSearchParams({ signId: String(word.signId), ...(unitId ? { unitId } : {}) })}`} className="text-link">练习这个词 <Riso name="arrowRight" size={16} plain /></Link></div>
            </div>
          </li>)}
        </ul> : <p className="empty">{book.q || unitId ? '没有符合条件的词语。' : book.tab === 'mistakes' ? '还没有错词。' : '还没有学过的词。'}</p>}
        <nav aria-label="词语本翻页" className="pager">
          {book.page > 1 ? <Link href={href({ page: String(book.page - 1) })} className="text-link"><Riso name="arrowLeft" size={16} plain /> 上一页</Link> : <span />}
          <span className="num">{book.page} / {book.pages}</span>
          {book.page < book.pages ? <Link href={href({ page: String(book.page + 1) })} className="text-link">下一页 <Riso name="arrowRight" size={16} plain /></Link> : <span />}
        </nav>
      </div>
    </div>
  </div>
}
