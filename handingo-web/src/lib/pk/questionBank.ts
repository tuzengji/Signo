import {
  getMeanings,
  getImageAbsolutePath,
  listSignsByTheme,
  getSign,
} from '@/lib/signDb/service'
import type { PkQuestionInternal, PkTheme } from './types'
import { getSignVideoUrl } from '@/lib/signDb/video'
import type { PkDifficulty } from './difficulty'
import { PK_DIFFICULTY_KEYS } from './difficulty'
import activityWords from './activity-words.json'

// Editorial familiarity order, not corpus frequency statistics. Remove unrelated
// signs from the legacy body tag rather than making advanced rounds off-topic.
const TOPIC_ORDER: Record<Exclude<PkTheme, '综合日常'>, number[]> = {
  常用语: [5321,3753,4819,5322,3755,4820,2138,1767,6178,3487,249,4592,4240,1045,4452,4706,2994,4259,2731,1801,5654,6581,422,2154,6179,2124,2666,6181,3754,197,1405,6642],
  数字: [6670,6671,6672,6673,6674,6675,6676,6677,6678,6679,6669,6680,6681,6682,6683,6684,6685,6686,6687,6688,6689,6690,6691,4686],
  身体: [4608,5059,3039,309,1463,3229,5060,5745,1819,5116,2663,476,5659,5816,3916,4424,1945,4290,875,5275,5588,1610,692,1755,1109,4468,5150,5725,4454,4243,5012,4587,583],
}

export function getPkCandidates(theme: PkTheme, difficulty?: PkDifficulty, size = 15) {
  if (theme === '综合日常') {
    return activityWords[difficulty ?? 'seedling'].filter((entry) => getImageAbsolutePath(entry.signId) !== null)
  }
  const all = listSignsByTheme(theme).filter((sign) => getImageAbsolutePath(sign.id) !== null)
  const order = TOPIC_ORDER[theme]
  let candidates = all.filter((sign) => !difficulty || order.includes(sign.id)).map((sign) => ({
    signId: sign.id, label: getMeanings(sign.id)[0]?.text,
  })).filter((entry): entry is { signId: number; label: string } => !!entry.label)
  // Alternative drawings of the same word must not occupy multiple question slots.
  candidates = candidates.filter((entry, index) => candidates.findIndex((other) => other.label === entry.label) === index)
  if (!difficulty) return candidates
  candidates.sort((a, b) => order.indexOf(a.signId) - order.indexOf(b.signId))
  // Small topic banks share familiar words; each level shifts towards less common words.
  const width = Math.min(candidates.length, Math.max(18, size + 3))
  const start = Math.round((candidates.length - width) * PK_DIFFICULTY_KEYS.indexOf(difficulty) / 3)
  return candidates.slice(start, start + width)
}

export function buildActivityRound(difficulty: PkDifficulty, count: number, rand: () => number = Math.random) {
  return buildPkQuestionSet('综合日常', rand, count, difficulty).map((question) => {
    const videoUrl = getSignVideoUrl(question.signId)
    return { ...question, explanation: getSign(question.signId)?.description ?? '', ...(videoUrl ? { videoUrl } : {}) }
  })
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

/** Build a 15-question topic PK set from sign_themed.db. Pure (given rand). */
export function buildPkQuestionSet(
  theme: PkTheme,
  rand: () => number,
  size = 15,
  difficulty?: PkDifficulty,
): PkQuestionInternal[] {
  const candidates = getPkCandidates(theme, difficulty, size)

  if (candidates.length < size) {
    throw new Error(
      `pk.questionBank: theme "${theme}" has only ${candidates.length} usable signs, need ${size}`,
    )
  }
  const allLabels = Array.from(new Set(candidates.map((c) => c.label)))
  if (allLabels.length < 4) {
    throw new Error(
      `pk.questionBank: theme "${theme}" needs at least 4 distinct labels for distractors`,
    )
  }

  const chosen = pickN(candidates, size, rand)

  return chosen.map(({ signId, label }) => {
    const distractorPool = allLabels.filter((l) => l !== label)
    const distractors = pickN(distractorPool, 3, rand)
    const choices = shuffle([label, ...distractors], rand)
    return {
      signId,
      choices,
      answerIndex: choices.indexOf(label),
      correctMeaning: label,
    }
  })
}
