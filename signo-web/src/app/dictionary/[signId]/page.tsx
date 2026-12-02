import Image from '@/components/ui/AppImage'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Riso, Scribble } from '@/components/ui/Riso'
import { getLibraryEntry } from '@/lib/signDb/library'
import { getSignVideoUrl } from '@/lib/signDb/video'
import { SignMediaPair } from '@/components/learn/SignMediaPair'

export default async function DictionaryEntryPage({ params }: { params: Promise<{ signId: string }> }) {
  const { signId } = await params
  const entry = getLibraryEntry(Number(signId))
  if (!entry) notFound()
  const videoUrl = getSignVideoUrl(entry.id)

  return (
    <div className="stack-lg rise">
      <div>
        <Link href="/dictionary" className="text-link back-link"><Riso name="arrowLeft" size={18} plain /> 返回词库</Link>
        <h1 className="page-title" style={{ marginTop: 8 }}>{entry.sourceEntry ?? entry.meanings[0]?.text}<Scribble draw /></h1>
        <p className="page-lead">{entry.source?.module ?? '通用手语四册'}</p>
      </div>
      <div className={videoUrl ? undefined : 'sign-hero entry-hero'}>
        <SignMediaPair videoUrl={videoUrl}>
          <div className="sign-frame" style={videoUrl ? undefined : { aspectRatio: 'auto', height: 'min(56vh, 440px)' }}>
            <Image src={`/api/signs/image/${entry.id}`} alt={entry.sourceEntry ?? '手语插图'} fill unoptimized sizes="(max-width: 520px) 90vw, 460px" priority />
          </div>
        </SignMediaPair>
        {videoUrl && <p className="small muted" style={{ marginTop: 8 }}>视频来源：以手予爱 · 分社手语词典</p>}
      </div>
      <section className="stack" style={{ gap: 14 }}>
        <h2 className="section-title">动作说明</h2>
        <p className="prose" data-testid="dictionary-description">{entry.description}</p>
        {entry.illustrations.length > 0 && (
          <ul className="figures" aria-label="动作图示" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {entry.illustrations.map((item) => (
              <li key={item.url} className="figure figure--lg">
                <Image src={item.url} alt={item.label} width={150} height={100} unoptimized />
                <p>{item.label}</p>
              </li>
            ))}
          </ul>
        )}
        {entry.meanings.length > 1 && (
          <p className="muted">相关表达：{entry.meanings.map((m) => m.text).join('、')}</p>
        )}
      </section>
      <hr className="rule" />
      <div className="small muted">
        <p>素材来源：{entry.source?.book ?? '《国家通用手语词典：全四册》'}</p>
        {entry.source && <p>整理来源：北京大学学生爱心社手语分社词库 · <a href={entry.source.sourceUrl} target="_blank" rel="noreferrer" className="text-link" style={{ minHeight: 0, display: 'inline' }}>查看原词条</a></p>}
      </div>
    </div>
  )
}
