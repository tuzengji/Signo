import { prisma } from '@/lib/db'
import type { Prisma } from '@/generated/prisma/client'

export type Transaction = Prisma.TransactionClient

// This app uses one SQLite file. Serialize write transactions in the process,
// including separately bundled Next routes, rather than racing read/write locks.
const shared = globalThis as unknown as { handingoWriteQueue?: Promise<unknown> }
export function transaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
  const result = (shared.handingoWriteQueue ?? Promise.resolve()).then(() => prisma.$transaction(work, { timeout: 20000 }))
  shared.handingoWriteQueue = result.catch(() => undefined)
  return result
}
