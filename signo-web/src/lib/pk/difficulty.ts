export const PK_DIFFICULTY_KEYS = ['seedling', 'leaf', 'branch', 'tree'] as const
export type PkDifficulty = typeof PK_DIFFICULTY_KEYS[number]

export const PK_DIFFICULTIES = [
  { key: 'seedling', label: '小树苗', level: 1, icon: '🌱', description: '从身边最熟悉的词开始', examples: '朋友、爸爸、苹果', audience: '第一次接触手语也可以参加' },
  { key: 'leaf', label: '小树叶', level: 2, icon: '🍃', description: '生活、出行与校园里的常用表达', examples: '医院、地铁、游泳', audience: '认识一些手语，试着多想一步' },
  { key: 'branch', label: '小树枝', level: 3, icon: '🌿', description: '更具体的办事与交流词语', examples: '预约、驾驶证、志愿者', audience: '适合有一定基础的参与者' },
  { key: 'tree', label: '小小树', level: 4, icon: '🌳', description: '较少见的抽象概念与专业词语', examples: '算法、细胞、透视', audience: '和熟悉手语的伙伴一起挑战' },
] as const

export function pkDifficulty(value: unknown) {
  return PK_DIFFICULTIES.find((item) => item.key === value) ?? PK_DIFFICULTIES[0]
}

export function difficultyFromConfig(config: string) {
  try { return PK_DIFFICULTIES.find((item) => item.key === JSON.parse(config).difficulty) } catch { return undefined }
}
