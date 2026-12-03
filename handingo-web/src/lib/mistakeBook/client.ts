'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { appFetch } from '@/lib/basePath'

/* 答题页上「加入错题本」按钮的状态。整页共用一份：从服务器取一次题号清单，
 * 之后这位同学点的每一下先记在本地（按钮立刻变），再按点的先后一个个告诉服务器；
 * 没存上就退回服务器上确认过的样子。连着点几下，每一下都算数。 */

let server = new Set<string>()
let loadedAt = 0
let loading = false
let changes = 0
let seq = 0
/** 还没得到服务器答复的改动 */
const local = new Map<string, { saved: boolean; seq: number }>()
const chains = new Map<string, Promise<boolean>>()
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((listener) => listener())
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
const isSaved = (questionId: string) => local.get(questionId)?.saved ?? server.has(questionId)

function load() {
  if (loading || Date.now() - loadedAt < 30_000) return
  loading = true
  const before = changes
  appFetch('/api/learn/mistake-book')
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { ids: string[] } | null) => {
      // 取数的这段时间里又点过按钮：这份清单可能已经旧了，不用它，下次再取
      if (!data || before !== changes) return
      server = new Set(data.ids)
      loadedAt = Date.now()
      emit()
    })
    .catch(() => {})
    .finally(() => { loading = false })
}

export function useMistakeSaved(questionId: string): boolean {
  useEffect(() => { load() }, [questionId])
  return useSyncExternalStore(subscribe, () => isSaved(questionId), () => false)
}

/** 现在按钮显示的是不是「已加入」（含还没存完的那一下）。 */
export function isMistakeSaved(questionId: string): boolean {
  return isSaved(questionId)
}

/** 返回这一下有没有存上。 */
export function setMistakeSaved(questionId: string, saved: boolean): Promise<boolean> {
  const mine = ++seq
  changes++
  local.set(questionId, { saved, seq: mine })
  emit()
  const send = async () => {
    let ok = false
    try {
      const res = await appFetch('/api/learn/mistake-book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, saved }),
      })
      ok = res.ok
      if (ok) {
        if (saved) server.add(questionId)
        else server.delete(questionId)
      }
    } catch { /* 断网等：当作没存上 */ }
    changes++
    // 后面没有更新的一下在排队，就以服务器确认过的为准
    if (local.get(questionId)?.seq === mine) local.delete(questionId)
    emit()
    return ok
  }
  const next = (chains.get(questionId) ?? Promise.resolve(true)).then(send)
  chains.set(questionId, next)
  return next
}
