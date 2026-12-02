export const PK_DIFFICULTY_KEYS = ['seedling', 'leaf', 'branch', 'tree'] as const
export type PkDifficulty = typeof PK_DIFFICULTY_KEYS[number]

export const PK_DIFFICULTIES = [
  { key: 'seedling', label: '小树苗', level: 1, icon: '🌱' },
  { key: 'leaf', label: '小树叶', level: 2, icon: '🍃' },
  { key: 'branch', label: '小树枝', level: 3, icon: '🌿' },
  { key: 'tree', label: '小小树', level: 4, icon: '🌳' },
] as const

export function pkDifficulty(value: unknown) {
  return PK_DIFFICULTIES.find((item) => item.key === value) ?? PK_DIFFICULTIES[0]
}

export function difficultyFromConfig(config: string) {
  try { return PK_DIFFICULTIES.find((item) => item.key === JSON.parse(config).difficulty) } catch { return undefined }
}
