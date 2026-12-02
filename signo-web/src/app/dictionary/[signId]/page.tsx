import Image from '@/components/ui/AppImage'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { getLibraryEntry } from '@/lib/signDb/library'
import { getSignVideoUrl } from '@/lib/signDb/video'
import { SignMediaPair } from '@/components/learn/SignMediaPair'

export default async function DictionaryEntryPage({ params }: { params: Promise<{ signId: string }> }) {
  const { signId } = await params
  const entry = getLibraryEntry(Number(signId))
  if (!entry) notFound()
  const videoUrl = getSignVideoUrl(entry.id)

  return (
    <div className="py-6 space-y-5 bloom-in">
      <Link href="/dictionary" className="text-[13px] text-moss">← 返回词库</Link>
      <div>
        <h1 className="brush-text text-[28px] leading-tight text-ink">{entry.sourceEntry ?? entry.meanings[0]?.text}</h1>
        <p className="mt-2 text-[12px] text-bark/65">{entry.source?.module ?? '通用手语四册'}</p>
      </div>
      <Card>
        <SignMediaPair videoUrl={videoUrl}>
          <div className="relative w-full rounded-xl overflow-hidden bg-white" style={{ height: videoUrl ? 'clamp(180px, 34vw, 285px)' : 'min(60vh, 460px)' }}>
            <Image src={`/api/signs/image/${entry.id}`} alt={entry.sourceEntry ?? '手语插图'} fill unoptimized sizes="(max-width: 520px) 90vw, 460px" className="object-contain" priority />
          </div>
        </SignMediaPair>
        {videoUrl && <p className="mt-2 text-[11px] text-bark/60">视频来源：以手予爱 · 分社手语词典</p>}
      </Card>
      <Card>
        <h2 className="brush-text text-[18px] text-ink">动作说明</h2>
        <p className="mt-3 whitespace-pre-line text-[14px] leading-7 text-bark/85" data-testid="dictionary-description">{entry.description}</p>
        {entry.illustrations.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-3" aria-label="动作图示">
            {entry.illustrations.map((item) => (
              <li key={item.url} className="rounded-xl bg-white p-2 text-center">
                <Image src={item.url} alt={item.label} width={150} height={100} unoptimized className="h-24 w-36 object-contain" />
                <p className="mt-1 text-[11px] text-bark/65">{item.label}</p>
              </li>
            ))}
          </ul>
        )}
        {entry.meanings.length > 1 && (
          <p className="mt-4 text-[12px] leading-6 text-bark/65">相关表达：{entry.meanings.map((m) => m.text).join('、')}</p>
        )}
      </Card>
      <div className="px-1 text-[11px] leading-6 text-bark/60">
        <p>素材来源：{entry.source?.book ?? '《国家通用手语词典：全四册》'}</p>
        {entry.source && <p>整理来源：北京大学学生爱心社手语分社词库 · <a href={entry.source.sourceUrl} target="_blank" rel="noreferrer" className="text-moss underline underline-offset-4">查看原词条</a></p>}
      </div>
    </div>
  )
}
