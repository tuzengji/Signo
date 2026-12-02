export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export function withBasePath(path: string): string {
  if (!path.startsWith('/') || path.startsWith('//') || !basePath || path === basePath || path.startsWith(`${basePath}/`)) return path
  return `${basePath}${path}`
}

export function appFetch(input: RequestInfo | URL, init?: RequestInit) {
  return globalThis.fetch(typeof input === 'string' ? withBasePath(input) : input, init)
}
