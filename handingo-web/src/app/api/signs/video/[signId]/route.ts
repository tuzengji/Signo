import { serveVideoRequest } from '@/lib/signDb/video'

export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ signId: string }> }

async function serve(request: Request, { params }: Context, head: boolean) {
  const { signId } = await params
  if (!/^[1-9]\d*$/.test(signId)) return new Response(null, { status: 404 })
  return serveVideoRequest(Number(signId), request, head)
}

export function GET(request: Request, context: Context) { return serve(request, context, false) }
export function HEAD(request: Request, context: Context) { return serve(request, context, true) }
