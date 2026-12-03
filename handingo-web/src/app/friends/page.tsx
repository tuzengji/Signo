import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { PageHead, Section } from '@/components/ui/blocks'
import { Mascot } from '@/components/forest/Mascot'
import { Avatar } from '@/components/ui/Avatar'
import { Riso } from '@/components/ui/Riso'
import { getSessionUser } from '@/lib/auth/session'
import { getHud } from '@/lib/progress/hud'
import { getWeeklyXpByUser } from '@/lib/progress/weekly'
import { lastMessageByFriend, unreadByFriend, type ChatMessage } from '@/lib/social/chat'
import { listFriends } from '@/lib/social/service'
import { AddFriendForm } from '@/components/social/AddFriendForm'
import { cn } from '@/lib/utils'

const TOP_PLATES = ['var(--color-butter)', 'var(--color-sky)', 'var(--color-peach)']

function preview(message: ChatMessage | undefined): string {
  if (!message) return '打个招呼吧'
  if (message.kind === 'cheer') return message.mine ? '你给 TA 加了油' : '给你加油！'
  if (message.kind === 'room') return message.mine ? '你发起了对战邀请' : '邀请你对战'
  return (message.mine ? '你：' : '') + message.body
}

export default async function FriendsPage() {
  const user = await getSessionUser()
  if (!user) redirect('/login')

  const friends = await listFriends(user.id)
  const [hud, weekly, unread, last] = await Promise.all([
    getHud(user.id), getWeeklyXpByUser([user.id]), unreadByFriend(user.id), lastMessageByFriend(user.id, friends.map((f) => f.id)),
  ])
  // 本周排行：自己和好友放在一起，按这周的经验排
  const board = [
    { id: user.id, me: true, nickname: user.nickname, avatar: user.avatar, tier: user.tier, friendCode: user.friendCode,
      weeklyXp: weekly.get(user.id) ?? 0, currentStreak: hud?.streak ?? 0, activeToday: hud?.streakLit ?? false },
    ...friends.map((f) => ({ ...f, me: false })),
  ].sort((a, b) => b.weeklyXp - a.weeklyXp || Number(b.me) - Number(a.me))
  const best = Math.max(1, ...board.map((row) => row.weeklyXp))

  return (
    <div className="stack-lg">
      <PageHead title="好友" />

      {friends.length === 0 ? (
        <div className="empty stack" data-testid="friends-empty">
          <Mascot name="firefly" className="h-24 w-24 bob" />
          <p>还没有好友。把你的好友码发给同学，或者输入对方的好友码。</p>
        </div>
      ) : (
        <Section title="本周排行" hint={<><span className="num">{friends.length}</span> 位好友</>}>
          <ol className="ranks" data-testid="friend-board">
            {board.map((row, i) => {
              const count = unread.get(row.id) ?? 0
              const inner = (
                <>
                  <span className={cn('rank-no num', i < 3 && 'is-top')} style={i < 3 ? { '--plate': TOP_PLATES[i] } as CSSProperties : undefined}>{i + 1}</span>
                  <span className={cn('friend-face', row.activeToday && 'is-active')} title={row.activeToday ? '今天学过了' : undefined}>
                    <Avatar avatar={row.avatar} className="h-12 w-12" />
                  </span>
                  <div className="grow min-w-0">
                    <p className="rank-name">
                      {row.nickname}
                      {row.me && <span className="tag tag--butter ml-2">你</span>}
                      <span className="friend-meta"><span className="num">L{row.tier}</span>{row.currentStreak > 0 && <><Riso name="flame" size={16} /><span className="num">{row.currentStreak}</span></>}</span>
                    </p>
                    <div className="friend-bar" aria-hidden><span style={{ width: `${Math.max(row.weeklyXp > 0 ? 6 : 0, Math.round(row.weeklyXp / best * 100))}%` }} /></div>
                    {!row.me && <p className={cn('friend-last', count > 0 && 'is-unread')}>{preview(last.get(row.id))}</p>}
                  </div>
                  <p className="rank-score"><span className="num">{row.weeklyXp}</span><small>XP</small></p>
                  {!row.me && (
                    <span className="friend-chat" aria-label={count > 0 ? `${count} 条新消息` : '聊天'}>
                      <Riso name="chat" size={26} />
                      {count > 0 && <span className="dot num" data-testid="friend-unread">{count > 9 ? '9+' : count}</span>}
                    </span>
                  )}
                </>
              )
              return (
                <li key={row.id} style={{ '--d': `${Math.min(i, 12) * 45}ms` } as CSSProperties}>
                  {row.me
                    ? <div className="rank rank--friend is-me">{inner}</div>
                    : <Link href={`/friends/${row.friendCode}`} className="rank rank--friend" data-testid="friend-row">{inner}</Link>}
                </li>
              )
            })}
          </ol>
        </Section>
      )}

      <div className="card card--plate card--loose stack" style={{ '--plate': 'var(--color-butter)' } as CSSProperties}>
        <div>
          <p className="field-label">你的好友码</p>
          <p className="code code--lg" data-testid="my-friend-code">{user.friendCode}</p>
        </div>
        <hr className="rule" />
        <AddFriendForm />
      </div>
    </div>
  )
}
