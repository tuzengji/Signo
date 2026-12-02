import { redirect } from 'next/navigation'

export default function MistakesPage() {
  redirect('/wordbook?tab=mistakes')
}