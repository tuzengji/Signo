import { redirect } from 'next/navigation'
import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'
import { Scribble } from '@/components/ui/Riso'
import { Mascot } from '@/components/forest/Mascot'
import { getSessionUser } from '@/lib/auth/session'
import { CreateTeamForm } from '@/components/teams/CreateTeamForm'

export default async function NewTeamPage() {
  const user = await getSessionUser()
  if (!user) redirect('/login')

  return (
    <div className="stack-lg" style={{ paddingTop: 12 }}>
      <header className="auth-head">
        <Mascot name="fox" className="h-28 w-28 bob" />
        <h1 className="page-title">开辟新队伍<Scribble draw /></h1>
      </header>

      <div className="rise-2"><CreateTeamForm /></div>

      <Link href="/teams" className={buttonClass('ink', 'md', 'btn--block')}>回到队伍列表</Link>
    </div>
  )
}
