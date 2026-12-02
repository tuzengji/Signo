'use client'

import { appFetch } from '@/lib/basePath'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, buttonClass } from '@/components/ui/button'
import { Avatar } from '@/components/ui/Avatar'
import { AVATARS, type AvatarKey } from '@/lib/profile/avatars'
import { BIO_MAX, NICKNAME_MAX } from '@/lib/profile/profile.schema'

/** 改头像、昵称和个人签名。 */
export function ProfileForm({ initial }: { initial: { nickname: string; bio: string; avatar: AvatarKey } }) {
  const router = useRouter()
  const [avatar, setAvatar] = useState<AvatarKey>(initial.avatar)
  const [nickname, setNickname] = useState(initial.nickname)
  const [bio, setBio] = useState(initial.bio)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!nickname.trim()) { setErr('昵称不能空着。'); return }
    setBusy(true); setErr(null)
    try {
      const res = await appFetch('/api/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname, bio, avatar }),
      })
      if (res.status === 401) { router.push('/login'); return }
      if (!res.ok) throw new Error(String(res.status))
      router.push('/me')
      router.refresh()
    } catch {
      setErr('没有保存成功，请再试一次。')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="stack-lg" noValidate>
      <fieldset className="fieldset">
        <legend className="legend">头像</legend>
        <div className="avatar-picker">
          {AVATARS.map((item) => (
            <button key={item.key} type="button" className="avatar-option" aria-pressed={avatar === item.key} aria-label={item.label}
              onClick={() => setAvatar(item.key)} data-testid={`avatar-${item.key}`}>
              <Avatar avatar={item.key} className="h-16 w-16" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <label className="field">
        <span className="field-label">昵称</span>
        <input className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={NICKNAME_MAX}
          autoComplete="nickname" data-testid="profile-nickname" />
      </label>

      <label className="field">
        <span className="field-label">个人签名</span>
        <input className="input" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={BIO_MAX}
          placeholder="写一句话" autoComplete="off" data-testid="profile-bio" />
      </label>

      {err && <p role="alert" className="notice notice--bad">{err}</p>}

      <div className="me-foot">
        <Link href="/me" className={buttonClass('ink', 'md', 'btn--block')}>取消</Link>
        <Button type="submit" className="btn--block" disabled={busy} data-testid="profile-save">{busy ? '正在保存…' : '保存'}</Button>
      </div>
    </form>
  )
}
