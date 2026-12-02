const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000

/** YYYY-MM-DD in Beijing time (UTC+8). */
export function beijingIsoDate(date = new Date()): string {
  return new Date(date.getTime() + BEIJING_OFFSET_MS).toISOString().slice(0, 10)
}

/** Inclusive Monday–today interval, using Beijing calendar dates. */
export function beijingWeekRange(date = new Date()) {
  const today = beijingIsoDate(date)
  const calendar = new Date(`${today}T00:00:00Z`)
  calendar.setUTCDate(calendar.getUTCDate() - (calendar.getUTCDay() + 6) % 7)
  return { start: calendar.toISOString().slice(0, 10), end: today }
}
