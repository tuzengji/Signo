import { ReviewFlow } from '@/components/review/ReviewFlow'

export default async function ReviewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const query = new URLSearchParams()
  for (const key of ['unitId', 'signId', 'mode']) if (typeof params[key] === 'string') query.set(key, params[key] as string)
  return <ReviewFlow key={query.toString()} query={query.toString()} chapter={typeof params.unitId === 'string'} />
}
