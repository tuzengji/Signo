'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { appFetch } from '@/lib/basePath'
import Image from '@/components/ui/AppImage'
import { Avatar } from '@/components/ui/Avatar'
import { Button, buttonClass } from '@/components/ui/button'
import { Riso } from '@/components/ui/Riso'
import { feel } from '@/lib/feel'
import { cn } from '@/lib/utils'
import type { ChatMessage, MessageKind } from '@/lib/social/chat'

const MAX = 200
const ERRORS: Record<string, string> = {
  TOO_FAST: '发得太快了，歇一下再发。',
  NOT_FRIENDS: '你们已经不是好友了。',
  BAD_MESSAGE: '这条消息发不出去。',
}

const clock = (iso: string) => new Date(iso).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
function dayLabel(iso: string): string {
  const day = new Date(iso); const now = new Date()
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString()
  if (same(day, now)) return '今天'
  if (same(day, new Date(now.getTime() - 86400000))) return '昨天'
  return day.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })
}

export function ChatRoom({ friend, week, initial }: {
  friend: { code: string; nickname: string; avatar: string; tier: number; streak: number }
  week: { mine: number; theirs: number }
  initial: ChatMessage[]
}) {
  const router = useRouter()
  const [messages, setMessages] = useState(initial)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const latest = useRef(initial.at(-1)?.at ?? null)

  const merge = useCallback((incoming: ChatMessage[]) => {
    if (incoming.length === 0) return
    setMessages((current) => {
      const known = new Set(current.map((message) => message.id))
      const fresh = incoming.filter((message) => !known.has(message.id))
      if (fresh.length === 0) return current
      if (fresh.some((message) => !message.mine)) feel.count()
      return [...current, ...fresh].sort((a, b) => a.at.localeCompare(b.at))
    })
    const newest = incoming.at(-1)!.at
    if (!latest.current || newest > latest.current) latest.current = newest
  }, [])

  // 每隔几秒问一次有没有新消息（页面在后台时不问）
  useEffect(() => {
    let stopped = false
    async function poll() {
      if (stopped || document.hidden) return
      try {
        const res = await appFetch(`/api/friends/${friend.code}/messages${latest.current ? `?after=${encodeURIComponent(latest.current)}` : ''}`)
        if (res.status === 403) { router.replace('/friends'); return }
        if (res.ok) merge((await res.json()).messages)
      } catch { /* 断网：下一轮再问 */ }
    }
    const timer = window.setInterval(poll, 3000)
    document.addEventListener('visibilitychange', poll)
    return () => { stopped = true; window.clearInterval(timer); document.removeEventListener('visibilitychange', poll) }
  }, [friend.code, merge, router])

  // 有新消息就滚到最下面
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [messages.length])

  async function send(kind: MessageKind, body = ''): Promise<boolean> {
    if (busy) return false
    setBusy(true); setError(null)
    try {
      const res = await appFetch(`/api/friends/${friend.code}/messages`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, body }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) { setError(ERRORS[data?.error] ?? '没发出去，再试一次。'); return false }
      merge([data.message])
      return true
    } catch { setError('没发出去，再试一次。'); return false } finally { setBusy(false) }
  }

  async function sendText() {
    const body = text.trim()
    if (!body) return
    if (await send('text', body)) setText('')
  }

  async function invite() {
    if (busy) return
    setError(null)
    try {
      const res = await appFetch('/api/pk/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      if (!res.ok) throw new Error(String(res.status))
      const { code } = await res.json()
      if (await send('room', code)) router.push(`/pk/room/${code}`)
    } catch { setError('房间没开成，再试一次。') }
  }

  const best = Math.max(1, week.mine, week.theirs)
  return (
    <div className="chat" data-testid="chat">
      <header className="chat-top">
        <Link href="/friends" className="icon-btn" aria-label="回到好友" data-testid="chat-back"><Riso name="arrowLeft" size={24} plain /></Link>
        <Link href={`/profile/${friend.code}`} className="chat-who" data-testid="chat-profile">
          <Avatar avatar={friend.avatar} className="h-11 w-11" />
          <span className="chat-name">
            <strong>{friend.nickname}</strong>
            <span className="friend-meta"><span className="num">L{friend.tier}</span>{friend.streak > 0 && <><Riso name="flame" size={16} /><span className="num">{friend.streak}</span></>}</span>
          </span>
        </Link>
      </header>

      {/* 这一周你和 TA 各攒了多少经验 */}
      <div className="versus" aria-label={`本周经验：你 ${week.mine}，${friend.nickname} ${week.theirs}`}>
        <span className="versus-side"><small>你</small><span className="num">{week.mine}</span></span>
        <span className="versus-bars" aria-hidden>
          <span className="versus-bar versus-bar--mine"><span style={{ width: `${Math.round(week.mine / best * 100)}%` }} /></span>
          <span className="versus-bar"><span style={{ width: `${Math.round(week.theirs / best * 100)}%` }} /></span>
        </span>
        <span className="versus-side versus-side--end"><small>TA</small><span className="num">{week.theirs}</span></span>
      </div>

      <div className="chat-log" role="log" aria-label="消息">
        {messages.length === 0 && <p className="chat-hint">还没有消息，打个招呼吧。</p>}
        {messages.map((message, i) => {
          const previous = messages[i - 1]
          const newDay = !previous || new Date(previous.at).toDateString() !== new Date(message.at).toDateString()
          return (
            <div key={message.id} className="chat-item">
              {newDay && <p className="chat-day">{dayLabel(message.at)}</p>}
              {message.kind === 'text' ? (
                <div className={cn('bubble-row', message.mine && 'is-mine')} data-testid="chat-message">
                  <p className="bubble">{message.body}</p>
                  <time className="bubble-time num" dateTime={message.at}>{clock(message.at)}</time>
                </div>
              ) : message.kind === 'cheer' ? (
                <div className="chat-card" data-testid="chat-cheer">
                  <Image src="/art/badges/first-perfect.svg" alt="" width={40} height={40} unoptimized className="pixel" />
                  <p>{message.mine ? `你给 ${friend.nickname} 加了油` : `${friend.nickname} 给你加油！`}</p>
                </div>
              ) : (
                <div className="chat-card chat-card--room" data-testid="chat-invite">
                  <Riso name="trophy" size={30} />
                  <p>{message.mine ? '你发起了对战邀请' : `${friend.nickname} 邀请你对战`}<small>房间 <span className="num">{message.body}</span></small></p>
                  <Link href={`/pk/room/${message.body}`} className={buttonClass(message.mine ? 'ink' : 'primary', 'sm')}>{message.mine ? '进房间' : '加入'}</Link>
                </div>
              )}
            </div>
          )
        })}
        <div ref={end} />
      </div>

      <div className="chat-bottom">
        {error && <p role="alert" className="chat-error">{error}</p>}
        <div className="chat-actions">
          <button type="button" className="chip" onClick={() => { feel.count(); void send('cheer') }} disabled={busy} data-testid="chat-cheer-button"><Riso name="star" size={18} /> 加油</button>
          <button type="button" className="chip" onClick={invite} disabled={busy} data-testid="chat-invite-button"><Riso name="trophy" size={18} /> 邀请对战</button>
        </div>
        <form className="chat-form" onSubmit={(event) => { event.preventDefault(); void sendText() }}>
          <input value={text} onChange={(event) => setText(event.target.value)} maxLength={MAX} placeholder="说点什么" aria-label="消息" className="input" enterKeyHint="send" autoComplete="off" data-testid="chat-input" />
          <Button type="submit" aria-label="发送" className="lookup-go" disabled={busy || !text.trim()} data-testid="chat-send"><Riso name="arrowRight" size={22} plain /></Button>
        </form>
      </div>
    </div>
  )
}
