'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Riso } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'
import { isMistakeSaved, setMistakeSaved, useMistakeSaved } from '@/lib/mistakeBook/client'

/* 「加入错题本」。答题前是题目下面一行安静的小按钮，出了结果之后是结果条里「继续」旁边的一块积木。
 * 再点一下就移出。 */
export function MistakeToggle({ questionId, variant = 'quiet', nudge = false }: {
  questionId: string
  variant?: 'quiet' | 'block'
  /** 刚答错：按钮晃一下，提醒可以收起来 */
  nudge?: boolean
}) {
  const saved = useMistakeSaved(questionId)
  const [failed, setFailed] = useState(false)
  const router = useRouter()

  async function toggle() {
    setFailed(false)
    // 以按钮此刻显示的为准取反：上一下还没存完时再点，也照样算数
    const ok = await setMistakeSaved(questionId, !isMistakeSaved(questionId))
    setFailed(!ok)
    if (ok) router.refresh()
  }

  const text = failed ? '没存上，再点一次' : saved ? (variant === 'block' ? '已加入' : '已加入错题本') : '加入错题本'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      data-testid="mistake-toggle"
      className={cn(variant === 'block' ? 'btn btn--lg keep keep--block' : 'keep keep--quiet', saved && 'is-saved', nudge && !saved && 'is-nudge')}
    >
      <Riso name={saved ? 'check' : 'bookmark'} size={variant === 'block' ? 20 : 18} plain />
      <span>{text}</span>
    </button>
  )
}

/** 错题本页面上每条记录的「移出」。 */
export function MistakeRemove({ questionId }: { questionId: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      className="text-link keep-remove"
      disabled={busy}
      data-testid="mistake-remove"
      onClick={async () => {
        setBusy(true)
        await setMistakeSaved(questionId, false)
        router.refresh()
        setBusy(false)
      }}
    >
      移出
    </button>
  )
}
