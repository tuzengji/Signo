export type WordEvent = {
  signId: number; label: string; initial: string; questionId: string
  unitId: string; unitTitle: string; at: Date; correct: boolean; origin: string
}
export type WordRecord = {
  signId: number; label: string; initial: string; questionId: string
  units: { id: string; title: string }[]
  wrongCount: number; correctCount: number; reviewStreak: number
  firstLearnedAt: Date | null; lastSeenAt: Date; lastWrongAt: Date | null
  nextReviewAt: Date; needsReview: boolean
}
const INTERVAL_DAYS = [1, 3, 7, 14, 30]
const collator = new Intl.Collator('zh-CN-u-co-pinyin', { numeric: true })

/** Only observed answers enter this reducer; unit unlocks are not evidence of learning. */
export function buildWordRecords(events: WordEvent[]): WordRecord[] {
  const words = new Map<number, WordRecord>()
  for (const event of [...events].sort((a, b) => +a.at - +b.at)) {
    let word = words.get(event.signId)
    if (!word) {
      word = { signId: event.signId, label: event.label, initial: event.initial,
        questionId: event.questionId, units: [], wrongCount: 0, correctCount: 0,
        reviewStreak: 0, firstLearnedAt: null, lastSeenAt: event.at, lastWrongAt: null,
        nextReviewAt: event.at, needsReview: false }
      words.set(event.signId, word)
    }
    word.lastSeenAt = event.at
    word.questionId = event.questionId
    if (!word.units.some((unit) => unit.id === event.unitId)) word.units.push({ id: event.unitId, title: event.unitTitle })
    if (!event.correct) {
      word.wrongCount++
      word.lastWrongAt = event.at
      word.needsReview = true
      word.reviewStreak = 0
      word.nextReviewAt = event.at
    } else {
      word.correctCount++
      word.firstLearnedAt ??= event.at
      if (event.origin === 'review') {
        word.needsReview = false
        word.reviewStreak++
        word.nextReviewAt = new Date(+event.at + INTERVAL_DAYS[Math.min(word.reviewStreak - 1, INTERVAL_DAYS.length - 1)] * 86400000)
      } else if (!word.wrongCount && !word.reviewStreak) {
        word.nextReviewAt = new Date(+event.at + 86400000)
      }
    }
  }
  return [...words.values()]
}

export function sortWordRecords(words: WordRecord[], tab: 'mistakes' | 'learned', sort: 'time' | 'frequency' | 'alpha') {
  return words.filter((word) => tab === 'mistakes' ? word.wrongCount > 0 : !!word.firstLearnedAt).sort((a, b) => {
    if (sort === 'frequency') return b.wrongCount - a.wrongCount || +(b.lastWrongAt ?? 0) - +(a.lastWrongAt ?? 0) || a.signId - b.signId
    if (sort === 'alpha') return Number(a.initial === '#') - Number(b.initial === '#') || collator.compare(a.initial, b.initial) || collator.compare(a.label, b.label) || a.signId - b.signId
    return +(tab === 'mistakes' ? b.lastWrongAt ?? 0 : b.firstLearnedAt ?? 0) - +(tab === 'mistakes' ? a.lastWrongAt ?? 0 : a.firstLearnedAt ?? 0) || a.signId - b.signId
  })
}
