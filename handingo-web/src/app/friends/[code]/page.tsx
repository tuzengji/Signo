import { notFound, redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth/session'
import { getWeeklyXpByUser } from '@/lib/progress/weekly'
import { listMessages } from '@/lib/social/chat'
import { getPublicProfileByCode } from '@/lib/social/service'
import { ChatRoom } from '@/components/social/ChatRoom'

/** 和一位好友聊天。不是好友就回到好友页。 */
export default async function ChatPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const friend = await getPublicProfileByCode(code, user.id)
  if (!friend) notFound()
  if (friend.relation !== 'friend') redirect('/friends')

  const [messages, weekly] = await Promise.all([listMessages(user.id, friend.id), getWeeklyXpByUser([user.id, friend.id])])
  return (
    <ChatRoom
      friend={{ code: friend.friendCode, nickname: friend.nickname, avatar: friend.avatar, tier: friend.tier, streak: friend.currentStreak }}
      week={{ mine: weekly.get(user.id) ?? 0, theirs: weekly.get(friend.id) ?? 0 }}
      initial={messages}
    />
  )
}
