import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { signDb, signDbImagesRoot } from '@/lib/signDb/db'
import { getSign } from '@/lib/signDb/service'
import { getSignVideoUrl } from '@/lib/signDb/video'
import type { PkQuestionInternal } from './types'
import type { PkDifficulty } from './difficulty'

/* 知识竞赛的题库：不分主题，整本词典就是题库。只按难度分成四个大池子，比拼时从里面随机抽词。
 *
 *   小树苗  日常主题里入门和初级的词（称呼、数字、亲属、身体、颜色、时间、食物、动物……）
 *   小树叶  日常主题里再往上的词（家居、自然、交通、情绪、就医、学习、职业、经济……）
 *   小树枝  《国家通用手语词典》里没有归进主题的通用词
 *   小小树  各学科的常用词（美术、计算机、体育、地理、历史、数学、物理、生物、化学）
 *
 * 分法用的是词典库里已有的标注（themes 表的难度顺序、source_entries 的来源），不是这里另编的名单，
 * 所以词典扩充后题库跟着变大。 */

export type PkCandidate = { signId: number; label: string; meanings: string[] }

const GENERAL = '通用手语四册'
/** themes 表里难度顺序到这里为止算「入门和初级」 */
const EASY_RANK = 12
const MAX_LABEL = 6
/** 一档至少要有这么多词，才不至于几局就出完 */
const MIN_POOL = 60

type Row = { id: number; image: string; theme: string | null; module: string | null }

/* 词典里查得到、但不拿来出题的词：涉及性、暴力、毒品、赌博的。比赛（尤其是投在大屏幕上的现场竞赛）里
 * 随机冒出这些词不合适。它们仍然在词典里，可以照常查。 */
const SKIP = /避孕|卖淫|嫖|强奸|通奸|淫秽|妓|色情|赤裸|阴茎|阴道|遗精|手淫|月经|乳房|自杀|杀人|暗杀|扼杀|枪决|死刑|吸毒|毒品|赌博|恐怖分子|法西斯|流氓|大屠杀|艾滋|流产|^屁$|^尿$|^杀$/

const clean = (text: string) => text.split('（')[0].replace(/[①-⑳❶-❿]/g, '').trim()
const usable = (label: string) => {
  const length = [...label].length
  return length >= 1 && length <= MAX_LABEL && !/[、，,;；\s()（）]/.test(label) && !SKIP.test(label)
}

let pools: Record<PkDifficulty, PkCandidate[]> | null = null

function loadPools(): Record<PkDifficulty, PkCandidate[]> {
  const db = signDb()
  const hasSources = !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='source_entries'").get()
  const rank = new Map(db.prepare<[], { name: string; rank: number }>('SELECT name, difficulty_rank AS rank FROM themes').all().map((row) => [row.name, row.rank]))
  const meanings = new Map<number, string[]>()
  for (const row of db.prepare<[], { id: number; text: string }>('SELECT sign_id AS id, text FROM meanings ORDER BY sign_id, order_in_entry, id').all()) {
    const list = meanings.get(row.id) ?? []
    const text = clean(row.text)
    if (text && !list.includes(text)) list.push(text)
    meanings.set(row.id, list)
  }
  const rows = db.prepare<[], Row>(
    `SELECT s.id, s.image_path AS image, s.theme,
     ${hasSources ? '(SELECT se.module FROM source_entries se WHERE se.sign_id = s.id ORDER BY source_key LIMIT 1)' : 'NULL'} AS module
     FROM signs s ORDER BY s.id`,
  ).all()
  const root = signDbImagesRoot()
  const out: Record<PkDifficulty, PkCandidate[]> = { seedling: [], leaf: [], branch: [], tree: [] }
  const taken: Record<PkDifficulty, Set<string>> = { seedling: new Set(), leaf: new Set(), branch: new Set(), tree: new Set() }
  for (const row of rows) {
    const words = meanings.get(row.id) ?? []
    const label = words[0]
    if (!label || !usable(label) || !existsSync(join(root, row.image))) continue
    const general = !row.module || row.module === GENERAL
    const ranks = String(row.theme ?? '').split('|').map((name) => rank.get(name)).filter((value): value is number => value !== undefined)
    const level: PkDifficulty = !general ? 'tree' : ranks.length === 0 ? 'branch' : Math.min(...ranks) <= EASY_RANK ? 'seedling' : 'leaf'
    // 同一个词的几种打法只占一个名额
    if (taken[level].has(label)) continue
    taken[level].add(label)
    out[level].push({ signId: row.id, label, meanings: words })
  }
  // 小一些的词典（比如公开仓库里那份没有学科词的）某一档可能几乎是空的：借相邻一档的词，保证每一档都开得了局
  const order: PkDifficulty[] = ['seedling', 'leaf', 'branch', 'tree']
  for (const [i, level] of order.entries()) {
    if (out[level].length >= MIN_POOL) continue
    const donor = [...order.slice(0, i).reverse(), ...order.slice(i + 1)].find((other) => out[other].length >= MIN_POOL)
    if (donor) out[level] = [...out[level], ...out[donor].filter((entry) => !taken[level].has(entry.label))]
  }
  return out
}

/** 这一档难度的整个池子（词典不会在运行中变，算一次就留着）。 */
export function getPkPool(difficulty: PkDifficulty): PkCandidate[] {
  pools ??= loadPools()
  return pools[difficulty]
}

export function pkPoolSizes(): Record<PkDifficulty, number> {
  pools ??= loadPools()
  return { seedling: pools.seedling.length, leaf: pools.leaf.length, branch: pools.branch.length, tree: pools.tree.length }
}

function pickN<T>(pool: T[], n: number, rand: () => number): T[] {
  const copy = pool.slice()
  const out: T[] = []
  while (out.length < n && copy.length) {
    const i = Math.floor(rand() * copy.length)
    out.push(copy.splice(i, 1)[0])
  }
  return out
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 从这一档的大池子里抽一组题。avoid 是最近出过的词：池子够大时不再出它们。给定 rand 时结果是确定的。 */
export function buildPkQuestionSet(
  rand: () => number,
  size = 15,
  difficulty: PkDifficulty = 'seedling',
  avoid?: ReadonlySet<number>,
): PkQuestionInternal[] {
  const pool = getPkPool(difficulty)
  if (pool.length < Math.max(size, 4)) {
    throw new Error(`pk.questionBank: "${difficulty}" has only ${pool.length} usable signs, need ${size}`)
  }
  const fresh = avoid?.size ? pool.filter((entry) => !avoid.has(entry.signId)) : pool
  // 没见过的不够一组时，先用没见过的，再拿见过的补齐
  const chosen = fresh.length >= size ? pickN(fresh, size, rand)
    : [...fresh, ...pickN(pool.filter((entry) => !fresh.includes(entry)), size - fresh.length, rand)]

  return shuffle(chosen, rand).map(({ signId, label, meanings }) => {
    // 干扰项：不能和正确答案同词，也不能是这个手势的另一个意思；优先字数相同的，猜起来不那么容易
    const length = [...label].length
    const others = pool.filter((entry) => entry.label !== label && !meanings.includes(entry.label))
    const alike = others.filter((entry) => [...entry.label].length === length)
    const distractors = pickN(alike.length >= 12 ? alike : others, 3, rand).map((entry) => entry.label)
    const choices = shuffle([label, ...distractors], rand)
    return { signId, choices, answerIndex: choices.indexOf(label), correctMeaning: label }
  })
}

/** 现场竞赛的一轮：题目带上动作说明和演示视频（主持人那一端要用）。 */
export function buildActivityRound(difficulty: PkDifficulty, count: number, rand: () => number = Math.random, avoid?: ReadonlySet<number>) {
  return buildPkQuestionSet(rand, count, difficulty, avoid).map((question) => {
    const videoUrl = getSignVideoUrl(question.signId)
    return { ...question, explanation: getSign(question.signId)?.description ?? '', ...(videoUrl ? { videoUrl } : {}) }
  })
}
