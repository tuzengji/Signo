import { signDb, signDbImagesRoot } from './db'
import { tidyDescription } from './text'
import { getSign, getMeanings } from './service'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import chapters from '../../../prisma/seed-data/authorized-expansion.json'

export type DictionarySource = { module: string; book: string; sourceUrl: string }
export type LibraryItem = { id: number; label: string; theme: string | null }
export type DictionaryIllustration = { url: string; label: string }

function hasSources(): boolean {
  return !!signDb().prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='source_entries'").get()
}

export function getDictionarySource(signId: number): DictionarySource | null {
  if (!hasSources()) return null
  return signDb().prepare<[number], DictionarySource>(
    `SELECT module, book, source_url AS sourceUrl FROM source_entries
     WHERE sign_id = ? ORDER BY source_key LIMIT 1`,
  ).get(signId) ?? null
}

export function listLibraryModules(): { name: string; count: number }[] {
  if (!hasSources()) return []
  return signDb().prepare<[], { name: string; count: number }>(
    'SELECT module AS name, COUNT(DISTINCT sign_id) AS count FROM source_entries GROUP BY module ORDER BY MIN(source_entry_id)',
  ).all()
}

export function listLibraryTopics() {
  return chapters.map((chapter) => ({
    key: chapter.key,
    title: chapter.title,
    count: new Set(chapter.lessons.flatMap((lesson) => lesson.terms)).size,
  }))
}

function sourceContent(signId: number): { title?: string; description?: string; illustrations?: { path: string; label: string }[] } | null {
  if (!hasSources()) return null
  const row = signDb().prepare<[number], { metadata_json: string }>(
    'SELECT metadata_json FROM source_entries WHERE sign_id=? ORDER BY source_key LIMIT 1',
  ).get(signId)
  try { return row ? JSON.parse(row.metadata_json) : null } catch { return null }
}

function illustrationFiles(signId: number) {
  const items = sourceContent(signId)?.illustrations
  if (!Array.isArray(items)) return []
  return items.filter((item) => typeof item?.path === 'string' && /^images\/pku\/inline-\d+-\d+\.(jpg|png|webp|gif)$/.test(item.path))
}

export function getDictionaryIllustrations(signId: number): DictionaryIllustration[] {
  return illustrationFiles(signId).map((item, index) => ({ url: `/api/signs/illustration/${signId}/${index}`, label: item.label }))
}

export function getDictionaryIllustrationPath(signId: number, index: number): string | null {
  if (!Number.isSafeInteger(signId) || signId <= 0 || !Number.isSafeInteger(index) || index < 0) return null
  const item = illustrationFiles(signId)[index]
  if (!item) return null
  const path = join(signDbImagesRoot(), item.path)
  return existsSync(path) ? path : null
}

export function searchLibrary(input: { q?: string; module?: string; topic?: string; page?: number }) {
  const q = (input.q ?? '').trim().slice(0, 80)
  const moduleName = (input.module ?? '').trim().slice(0, 40)
  const topicKey = (input.topic ?? '').trim().slice(0, 40)
  const where: string[] = []
  const args: (string | number)[] = []
  const sources = hasSources()
  if (q) {
    const term = `%${q.replace(/[\\%_]/g, '\\$&')}%`
    where.push(`(s.source_entry LIKE ? ESCAPE '\\' OR s.id IN (
      SELECT m.sign_id FROM meanings m WHERE m.text LIKE ? ESCAPE '\\')${sources ? " OR s.id IN (SELECT se.sign_id FROM source_entries se WHERE se.title LIKE ? ESCAPE '\\')" : ''})`)
    args.push(term, term)
    if (sources) args.push(term)
  }
  if (moduleName) {
    where.push(sources ? 's.id IN (SELECT DISTINCT se.sign_id FROM source_entries se WHERE se.module=?)' : '0')
    if (sources) args.push(moduleName)
  }
  if (topicKey) {
    const chapter = chapters.find((item) => item.key === topicKey)
    if (sources && chapter) {
      const terms = [...new Set(chapter.lessons.flatMap((lesson) => lesson.terms))]
      where.push(`s.id IN (SELECT DISTINCT se.sign_id FROM source_entries se WHERE se.module=? AND se.title IN (${terms.map(() => '?').join(',')}))`)
      args.push(chapter.module, ...terms)
    } else {
      where.push('0')
    }
  }
  const condition = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const total = signDb().prepare<unknown[], { total: number }>(`SELECT COUNT(*) AS total FROM signs s ${condition}`).get(...args)!.total
  const pageSize = 24
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(pages, Math.max(1, Number.isSafeInteger(input.page) ? input.page! : 1))
  const items = signDb().prepare<unknown[], LibraryItem>(
    `SELECT s.id, COALESCE(${sources ? '(SELECT se.title FROM source_entries se WHERE se.sign_id=s.id ORDER BY source_key LIMIT 1)' : 'NULL'}, s.source_entry) AS label,
     s.theme FROM signs s ${condition}
     ORDER BY s.id LIMIT ? OFFSET ?`,
  ).all(...args, pageSize, (page - 1) * pageSize)
  return { items, total, page, pages, q, module: moduleName, topic: topicKey }
}

export function getLibraryEntry(id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) return null
  const sign = getSign(id)
  const content = sign ? sourceContent(id) : null
  return sign ? { ...sign, sourceEntry: content?.title ?? sign.sourceEntry,
    description: tidyDescription(content?.description) ?? sign.description,
    meanings: getMeanings(id), source: getDictionarySource(id), illustrations: getDictionaryIllustrations(id) } : null
}
