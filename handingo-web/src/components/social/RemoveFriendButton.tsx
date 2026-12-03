'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { appFetch } from '@/lib/basePath'
import { Button } from '@/components/ui/button'

/** 删除好友：先问一句。删掉之后互相都看不到对方在好友列表里，也不能再发消息。 */
export function RemoveFriendButton({ friendCode, nickname }: { friendCode: string; nickname: string }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)

  async function remove() {
    setBusy(true)
    try {
      await appFetch('/api/friends/remove', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: friendCode }) })
      dialog.current?.close()
      router.push('/friends')
      router.refresh()
    } finally { setBusy(false) }
  }

  return (
    <>
      <button type="button" className="text-link keep-remove" onClick={() => dialog.current?.showModal()} data-testid="friend-remove">删除好友</button>
      <dialog ref={dialog} className="sheet leave" data-testid="friend-remove-sheet">
        <h2 className="leave-title">删除好友「{nickname}」吗？</h2>
        <p className="leave-note">删除后你们不能再互发消息。</p>
        <Button size="lg" className="btn--block" onClick={() => dialog.current?.close()}>先不删</Button>
        <Button variant="ghost" className="btn--block leave-go" onClick={remove} disabled={busy} data-testid="friend-remove-confirm">删除</Button>
      </dialog>
    </>
  )
}
