import words from './activity-words.json'
import type { PkDifficulty } from './difficulty'

export const DEFAULT_ACTIVITY_COUNT = 10
export const ACTIVITY_LIMITS: Record<PkDifficulty, number> = {
  seedling: words.seedling.length,
  leaf: words.leaf.length,
  branch: words.branch.length,
  tree: words.tree.length,
}
export const MAX_ACTIVITY_COUNT = Math.max(...Object.values(ACTIVITY_LIMITS))
