/* 服务器推送（text/event-stream）。对局和房间都用它把状态变化推给浏览器。 */

const headers = { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' }

export function sseFormat(event: { type: string }) {
  return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`
}

/** 只发一条就结束的应答。 */
export function sseOnce(event: { type: string }) {
  return new Response(sseFormat(event), { headers })
}

/** 开一条推送。attach 拿到 send 和 close，返回退订函数；浏览器断开或调 close 时自动收尾。 */
export function sseStream<E extends { type: string }>(
  req: Request,
  attach: (send: (event: E) => void, close: () => void) => () => void,
) {
  let cleanup = () => {}
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder()
      let closed = false
      let unsubscribe = () => {}
      cleanup = () => {
        if (closed) return
        closed = true
        unsubscribe()
        clearInterval(timer)
        req.signal.removeEventListener('abort', cleanup)
        try { controller.close() } catch {}
      }
      const write = (text: string) => {
        if (!closed) try { controller.enqueue(encoder.encode(text)) } catch { cleanup() }
      }
      const timer = setInterval(() => write(': ping\n\n'), 20_000)
      timer.unref?.()
      req.signal.addEventListener('abort', cleanup, { once: true })
      if (req.signal.aborted) { cleanup(); return }
      write(': connected\n\n')
      unsubscribe = attach((event) => write(sseFormat(event)), () => queueMicrotask(cleanup))
      if (closed) unsubscribe()
    },
    cancel() { cleanup() },
  })
  return new Response(stream, { headers })
}
