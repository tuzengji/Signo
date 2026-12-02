import Link from 'next/link'
import { withBasePath } from '@/lib/basePath'
import Image from '@/components/ui/AppImage'
import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth/session'
import { getWordbook } from '@/lib/vocabulary/service'
import { getLessonTree } from '@/lib/curriculum/service'
import { Card } from '@/components/ui/card'

const dateLabel = (date: Date | null) => date ? date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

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
  return <div className="py-6 space-y-5 bloom-in">
    <div><h1 className="brush-text text-[28px] text-ink">词语本</h1>
      <p className="mt-1 text-[13px] text-bark/65">收好学过的词，也把容易混淆的再练一遍。</p></div>
    <nav aria-label="词语本分类" className="grid grid-cols-2 gap-2">
      {([['mistakes', '错题本', book.mistakes], ['learned', '已学本', book.learned]] as const).map(([tab, label, count]) =>
        <Link key={tab} href={href({ tab, sort: 'time', page: '1' })} aria-current={book.tab === tab ? 'page' : undefined}
          className={`rounded-xl border px-4 py-3 text-center text-[14px] ${book.tab === tab ? 'border-moss bg-moss text-cream' : 'border-bark/20 bg-cream text-bark'}`}>
          {label} · {count}
        </Link>)}
    </nav>
    <p className="text-[12px] leading-relaxed text-bark/60">{book.tab === 'mistakes' ? '同一个词合并记录错频，复习后仍保留错误历史。' : '收录实际答对过的词；通关时跳过的词不会自动加入。'}</p>
    <Card><form key={`${book.tab}:${book.sort}:${book.q}:${unitId}`} action={withBasePath('/wordbook')} className="space-y-3">
      <input type="hidden" name="tab" value={book.tab} />
      <label className="block text-[12px] text-bark/70">查找词语
        <input name="q" defaultValue={book.q} maxLength={80} placeholder="输入词语或同义词" className="mt-1 w-full rounded-xl border border-bark/20 bg-cream px-3 py-2 text-[14px]" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[12px] text-bark/70">章节
          <select name="unitId" defaultValue={unitId} className="mt-1 w-full rounded-xl border border-bark/20 bg-cream p-2 text-[13px]">
            <option value="">全部章节</option>{tree.map(({ unit }) => <option key={unit.id} value={unit.id}>{unit.title}</option>)}
          </select></label>
        <label className="text-[12px] text-bark/70">排序
          <select name="sort" defaultValue={book.sort} className="mt-1 w-full rounded-xl border border-bark/20 bg-cream p-2 text-[13px]">
            <option value="time">{book.tab === 'mistakes' ? '最近答错在前' : '最近学到在前'}</option>
            {book.tab === 'mistakes' ? <option value="frequency">错频从高到低</option> : <option value="alpha">首字母 A—Z</option>}
          </select></label>
      </div>
      <button className="w-full rounded-xl bg-moss py-2.5 text-[14px] text-cream" type="submit">查看词语</button>
    </form></Card>
    <div className="flex items-center justify-between text-[12px] text-bark/65"><span>共 {book.total} 个词语</span>
      <Link className="text-moss" href={`/review?${new URLSearchParams({ ...(unitId ? { unitId } : {}), mode: book.tab === 'mistakes' ? 'mistakes' : 'learned' })}`}>复习一组 →</Link></div>
    {book.items.length ? <ul className="space-y-3" data-testid="wordbook-list">
      {book.items.map((word) => <li key={word.signId} className="paper rounded-2xl border border-bark/15 p-3">
        <div className="flex gap-3">
          <Link href={`/dictionary/${word.signId}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-white">
            <Image src={`/api/signs/image/${word.signId}`} alt={word.label} fill unoptimized sizes="96px" className="object-contain" /></Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2"><span className="text-[11px] text-moss">{word.initial}</span><Link href={`/dictionary/${word.signId}`} className="text-[16px] font-medium text-ink">{word.label}</Link></div>
            <p className="mt-1 text-[12px] text-bark/65">{word.units.map((unit) => unit.title).join(' · ')}</p>
            <p className="mt-1 text-[12px] text-bark/65">{book.tab === 'mistakes' ? `答错 ${word.wrongCount} 次 · ${word.needsReview ? '待巩固' : '已复习'}` : `首次答对 ${dateLabel(word.firstLearnedAt)}`}</p>
            {book.tab === 'mistakes' && <p className="mt-1 text-[11px] text-bark/55">最近答错 {dateLabel(word.lastWrongAt)}</p>}
          </div>
        </div>
        <div className="mt-2 flex justify-between text-[12px] text-moss"><Link href={`/dictionary/${word.signId}`}>查看动作说明</Link>
          <Link href={`/review?${new URLSearchParams({ signId: String(word.signId), ...(unitId ? { unitId } : {}) })}`}>练习这个词 →</Link></div>
      </li>)}
    </ul> : <Card><p className="py-6 text-center text-[14px] text-bark/65">{book.q || unitId ? '当前条件下还没有词语，试试其他章节或关键词。' : book.tab === 'mistakes' ? '暂时没有记录到错词，继续学习吧。' : '实际答对一个词后，它就会出现在这里。'}</p></Card>}
    <nav aria-label="词语本翻页" className="flex justify-between text-[13px] text-moss">
      {book.page > 1 ? <Link href={href({ page: String(book.page - 1) })}>← 上一页</Link> : <span />}
      <span>{book.page}/{book.pages}</span>
      {book.page < book.pages ? <Link href={href({ page: String(book.page + 1) })}>下一页 →</Link> : <span />}
    </nav>
  </div>
}
