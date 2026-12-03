import Link from 'next/link'
import { Riso } from '@/components/ui/Riso'

/** 「词典」这一栏里的两页：查词的词典，和自己收下的错题本。放在两页的同一个位置，点一下切过去。 */
export function BookSwitch({ current }: { current: 'dictionary' | 'mistakes' }) {
  return (
    <nav aria-label="词典和错题本" className="seg" data-testid="book-switch">
      <Link href="/dictionary" aria-current={current === 'dictionary' ? 'page' : undefined} className="seg-item" data-testid="switch-dictionary">
        <Riso name="book" size={20} plain /> 词典
      </Link>
      <Link href="/mistakes" aria-current={current === 'mistakes' ? 'page' : undefined} className="seg-item" data-testid="switch-mistakes">
        <Riso name="bookmark" size={20} plain /> 错题本
      </Link>
    </nav>
  )
}
