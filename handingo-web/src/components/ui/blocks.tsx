import Link from 'next/link'
import type { ReactNode } from 'react'
import { Riso, Scribble, type RisoName } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'

/** 页面标题：宋体大字，下面一笔手画线。右侧可以放一个操作。 */
export function PageHead({ title, lead, action }: { title: ReactNode; lead?: ReactNode; action?: ReactNode }) {
  return (
    <header className="head rise">
      <div className="head-row">
        <h1 className="page-title">{title}<Scribble draw /></h1>
        {action}
      </div>
      {lead && <p className="page-lead">{lead}</p>}
    </header>
  )
}

export function Section({ title, hint, href, hrefLabel, children, className }: {
  title: ReactNode
  hint?: ReactNode
  href?: string
  hrefLabel?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('section', className)}>
      <div className="section-head">
        <h2 className="section-title">{title}{hint != null && <small>{hint}</small>}</h2>
        {href && hrefLabel && <Link href={href} className="text-link section-more">{hrefLabel} <Riso name="arrowRight" size={16} plain /></Link>}
      </div>
      {children}
    </section>
  )
}

/** 一行可以点进去的条目：左边图标或小动物，中间标题和说明，右边箭头或状态。 */
export function RowLink({ href, icon, lead, title, note, end, testId, className }: {
  href: string
  icon?: RisoName
  lead?: ReactNode
  title: ReactNode
  note?: ReactNode
  end?: ReactNode
  testId?: string
  className?: string
}) {
  return (
    <Link href={href} data-testid={testId} className={cn('card card--tight row-link', className)}>
      {icon ? <Riso name={icon} size={30} /> : lead}
      <div className="grow">
        <p className="row-title">{title}</p>
        {note && <p className="row-note">{note}</p>}
      </div>
      {end}
      <Riso name="arrowRight" size={20} plain className="go" />
    </Link>
  )
}

export function Stat({ label, value, unit, accent = false, testId, children }: {
  label: string
  value?: ReactNode
  unit?: string
  accent?: boolean
  testId?: string
  children?: ReactNode
}) {
  return (
    <div className={cn('stat', accent && 'stat--accent')}>
      <span className="stat-value" data-testid={testId}>
        {children ?? <><span className="num">{value}</span>{unit && <small>{unit}</small>}</>}
      </span>
      <span className="stat-label">{label}</span>
    </div>
  )
}

export function Streak({ days }: { days: number }) {
  return <><Riso name="flame" size={24} plain={days <= 0} /><span className="num">{days}</span><small>天</small></>
}
