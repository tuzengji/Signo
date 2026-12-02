import Image from '@/components/ui/AppImage'
import Link from 'next/link'
import { withBasePath } from '@/lib/basePath'
import { Card } from '@/components/ui/card'
import { listLibraryModules, listLibraryTopics, searchLibrary } from '@/lib/signDb/library'

export default async function DictionaryPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  const scalar = (key: string) => typeof query[key] === 'string' ? query[key] as string : ''
  const result = searchLibrary({ q: scalar('q'), module: scalar('module'), topic: scalar('topic'), page: Number(scalar('page') || 1) })
  const modules = listLibraryModules()
  const topics = listLibraryTopics()
  const pageLink = (page: number) => `/dictionary?${new URLSearchParams({ q: result.q, module: result.module, topic: result.topic, page: String(page) })}`

  return (
    <div className="py-6 space-y-5 bloom-in">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="brush-text text-[28px] text-ink">手语词库</h1>
          <p className="mt-1 text-[13px] text-bark/65">查一个词，学会一段新的表达。</p>
        </div>
        <Link href="/" className="shrink-0 text-[13px] text-moss pt-2">回到森林 →</Link>
      </div>

      <Card>
        <form action={withBasePath('/dictionary')} method="get" className="space-y-3">
          <label className="block text-[12px] text-bark/70">
            查找词语或同义词
            <input name="q" defaultValue={result.q} maxLength={80} placeholder="例如：爸爸、地铁、键盘" className="mt-1 w-full rounded-xl border border-bark/20 bg-cream px-3 py-2.5 text-[14px] text-ink" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0 flex-1 text-[12px] text-bark/70">
              词库来源
              <select name="module" defaultValue={result.module} className="mt-1 w-full rounded-xl border border-bark/20 bg-cream px-3 py-2.5 text-[13px] text-ink">
                <option value="">全部词库</option>
                {modules.map((m) => <option key={m.name} value={m.name}>{m.name} · {m.count.toLocaleString('zh-CN')}</option>)}
              </select>
            </label>
            <label className="block min-w-0 text-[12px] text-bark/70">
              课程主题
              <select name="topic" defaultValue={result.topic} className="mt-1 w-full rounded-xl border border-bark/20 bg-cream px-3 py-2.5 text-[13px] text-ink">
                <option value="">全部主题</option>
                {topics.map((topic) => <option key={topic.key} value={topic.key}>{topic.title} · {topic.count} 词</option>)}
              </select>
            </label>
          </div>
          <button type="submit" className="w-full rounded-xl bg-moss px-5 py-2.5 text-[14px] text-cream">查找</button>
        </form>
      </Card>

      <p className="text-[12px] text-bark/65" data-testid="dictionary-count">找到 {result.total.toLocaleString('zh-CN')} 个手语 · 第 {result.page} / {result.pages} 页</p>
      {result.items.length ? (
        <ul className="grid grid-cols-2 gap-3">
          {result.items.map((item) => (
            <li key={item.id}>
              <Link href={`/dictionary/${item.id}`} className="block h-full paper rounded-2xl border border-bark/10 p-2.5 transition-colors hover:border-moss/50" data-testid="dictionary-entry">
                <div className="relative aspect-square rounded-xl overflow-hidden bg-white">
                  <Image src={`/api/signs/image/${item.id}`} alt={item.label ?? '手语插图'} fill unoptimized sizes="(max-width: 520px) 44vw, 220px" className="object-contain" />
                </div>
                <p className="mt-2 break-words text-[13px] font-medium leading-snug text-ink">{item.label}</p>
                <p className="mt-1 text-[11px] text-moss">查看动作说明 →</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Card><p className="py-5 text-center text-[14px] text-bark/70">还没有找到这个词，试试同义词，或选择全部词库和全部主题。</p></Card>
      )}
      <nav aria-label="词库翻页" className="flex items-center justify-between gap-3 text-[13px] text-moss">
        {result.page > 1 ? <Link href={pageLink(result.page - 1)}>← 上一页</Link> : <span className="text-bark/35">← 上一页</span>}
        <span className="text-bark/60">{result.page} / {result.pages}</span>
        {result.page < result.pages ? <Link href={pageLink(result.page + 1)}>下一页 →</Link> : <span className="text-bark/35">下一页 →</span>}
      </nav>
    </div>
  )
}
