export function isImmersiveRoute(pathname: string): boolean {
  return (
    (pathname.startsWith('/learn') && !pathname.startsWith('/learn/dialogues/')) ||
    pathname.startsWith('/exam') ||
    pathname === '/review'
  )
}
