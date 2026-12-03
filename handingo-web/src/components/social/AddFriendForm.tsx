'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import type { AddFriendInput } from '@/lib/social/friends.schema'

export function AddFriendForm() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setOk(null)
    setBusy(true)
    try {
      const payload: AddFriendInput = { code: code.trim().toUpperCase() }
      const res = await appFetch('/api/friends/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) {
        const messages: Record<string, string> = { 'no one found with that code': '没有找到这个好友码，请检查后重试。', 'that is your own code': '这是你自己的好友码。', 'bad input': '请填写有效的好友码。', unauthorized: '请先登录后再添加好友。' }
        setErr(messages[j.error] || '添加未成功，请稍后重试。')
        return
      }
      setOk(`${j.friend.nickname} 已经是你的好友`)
      setCode('')
      router.refresh()
    } catch {
      setErr('连接中断，请重新添加。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 12 }}>
      <div className="inline-form">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="输入 6 位好友码"
          aria-label="好友码"
          maxLength={12}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="input input--code"
          data-testid="friend-code-input"
        />
        <Button type="submit" size="md" disabled={busy || !code.trim()} data-testid="friend-add">
          {busy ? '加入中' : '加好友'}
        </Button>
      </div>
      {err && <p role="alert" className="notice notice--bad">{err}</p>}
      {ok && <p role="status" className="notice notice--good">{ok}</p>}
    </form>
  )
}
