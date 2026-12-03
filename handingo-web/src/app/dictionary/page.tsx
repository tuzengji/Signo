import Image from '@/components/ui/AppImage'
import Link from 'next/link'
import { withBasePath } from '@/lib/basePath'
import { Button } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { PageHead } from '@/components/ui/blocks'
import { Select } from '@/components/ui/Select'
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
    <div className="stack-lg">
      <PageHead title="手语词库"
        action={<Link href="/" className="text-link shrink-0">回到森林 <Riso name="arrowRight" size={16} plain /></Link>} />

      <div className="lookup">
        <form action={withBasePath('/dictionary')} method="get" className="lookup-side stack" style={{ gap: 14 }}>
          <label className="field">
            <span className="field-label">查找词语或同义词</span>
            <input name="q" defaultValue={result.q} maxLength={80} placeholder="例如：爸爸、地铁、键盘" className="input" enterKeyHint="search" />
          </label>
          <div className="options options--2">
            <div className="field">
              <span className="field-label" id="dictionary-module-label">词库来源</span>
              <Select key={`module:${result.module}`} name="module" defaultValue={result.module} labelledBy="dictionary-module-label" testId="dictionary-module"
                options={[{ value: '', label: '全部词库' }, ...modules.map((m) => ({ value: m.name, label: m.name, note: m.count.toLocaleString('zh-CN') }))]} />
            </div>
            <div className="field">
              <span className="field-label" id="dictionary-topic-label">课程主题</span>
              <Select key={`topic:${result.topic}`} name="topic" defaultValue={result.topic} labelledBy="dictionary-topic-label" testId="dictionary-topic"
                options={[{ value: '', label: '全部主题' }, ...topics.map((topic) => ({ value: topic.key, label: topic.title, note: String(topic.count) }))]} />
            </div>
          </div>
          <Button type="submit" className="btn--block"><Riso name="search" size={18} plain /> 查找</Button>
        </form>

        <div className="lookup-main stack">
          <p className="lookup-bar" data-testid="dictionary-count">找到 {result.total.toLocaleString('zh-CN')} 个手语 · 第 {result.page} / {result.pages} 页</p>
          {result.items.length ? (
            <ul className="tiles">
              {result.items.map((item) => (
                <li key={item.id}>
                  <Link href={`/dictionary/${item.id}`} className="tile" data-testid="dictionary-entry">
                    <span className="sign-frame">
                      <Image src={`/api/signs/image/${item.id}`} alt={item.label ?? '手语插图'} fill unoptimized sizes="(max-width: 520px) 44vw, 220px" loading="lazy" />
                    </span>
                    <span className="tile-name">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">没有找到这个词。</p>
          )}
          <nav aria-label="词库翻页" className="pager">
            {result.page > 1 ? <Link href={pageLink(result.page - 1)} className="text-link"><Riso name="arrowLeft" size={16} plain /> 上一页</Link> : <span className="pager-off">上一页</span>}
            <span className="num">{result.page} / {result.pages}</span>
            {result.page < result.pages ? <Link href={pageLink(result.page + 1)} className="text-link">下一页 <Riso name="arrowRight" size={16} plain /></Link> : <span className="pager-off">下一页</span>}
          </nav>
        </div>
      </div>
    </div>
  )
}
