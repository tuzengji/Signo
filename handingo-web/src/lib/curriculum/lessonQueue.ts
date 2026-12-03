/** Pure logic for the "wrong → requeue at tail, right → pop head" lesson flow.
 *  Extracted so it can be unit-tested without mounting a React tree. */

export type QueueItem = { id: string }

export function advanceQueue<T extends QueueItem>(queue: T[], isCorrect: boolean): T[] {
  if (queue.length === 0) return queue
  if (isCorrect) return queue.slice(1)
  const [head, ...rest] = queue
  return [...rest, head]
}

/** Word retries stay before the first sentence in a combined main-path lesson. */
export function advanceLessonQueue<T extends QueueItem & { type: string }>(queue: T[], isCorrect: boolean): T[] {
  if (!isCorrect) {
    const firstSentence = queue.findIndex((item) => item.type === 'sentence-meaning')
    if (firstSentence > 0) {
      return [...advanceQueue(queue.slice(0, firstSentence), false), ...queue.slice(firstSentence)]
    }
  }
  return advanceQueue(queue, isCorrect)
}

/** Count of unique questions already answered correctly.
 *  Works only given the original total and current queue length because
 *  incorrect answers keep the item in the queue (just rotated). */
export function correctCount(total: number, queueLength: number): number {
  return Math.max(0, Math.min(total, total - queueLength))
}
