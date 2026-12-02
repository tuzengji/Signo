import { redirect } from 'next/navigation'
import { PageHead } from '@/components/ui/blocks'
import { ProfileForm } from '@/components/profile/ProfileForm'
import { getSessionUser } from '@/lib/auth/session'
import { getMyProfile } from '@/lib/profile/service'

export const metadata = { title: '编辑资料 · 手语多邻国' }

export default async function EditProfilePage() {
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const profile = await getMyProfile(user.id)
  if (!profile) redirect('/login')
  return (
    <div className="profile-edit stack-lg rise">
      <PageHead title="编辑资料" />
      <ProfileForm initial={profile} />
    </div>
  )
}
