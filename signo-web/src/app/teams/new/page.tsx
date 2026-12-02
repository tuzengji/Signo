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
        <p className="page-lead">邀请 1–3 位林友一同赶路。</p>
      </header>

      <div className="rise-2"><CreateTeamForm /></div>

      <ul className="notes rise-3">
        <li>队伍最多 4 人，你作为队长自动加入</li>
        <li>队员每日任务（100 XP）全员达成 → 触发团队加成</li>
        <li>2 人 +19% · 3 人 +20% · 4 人 +21%，按各自当天 XP 计算</li>
        <li>每支队伍每天只结算一次，不会重复发放</li>
      </ul>

      <Link href="/teams" className={buttonClass('ink', 'md', 'btn--block')}>回到队伍列表</Link>
    </div>
  )
}
