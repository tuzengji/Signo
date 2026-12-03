/* 每个人最近在对战里见过的词（记在内存里，重启就清空）。出题时避开，连着打几局不会老碰到同样的词。 */

const KEEP = 300
const seen = new Map<string, number[]>()

export function recentSigns(userIds: string[]): Set<number> {
  return new Set(userIds.flatMap((id) => seen.get(id) ?? []))
}

export function rememberSigns(userIds: string[], signIds: number[]) {
  for (const id of userIds) {
    const list = [...(seen.get(id) ?? []), ...signIds]
    seen.set(id, list.slice(-KEEP))
  }
}

/** 只给测试用 */
export function forgetAllSigns() { seen.clear() }
