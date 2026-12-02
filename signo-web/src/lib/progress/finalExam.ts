import { prisma } from '@/lib/db'
import { beijingIsoDate } from '@/lib/date'

export type ExamGate =
  | { state: 'available' }
  | { state: 'locked-passed'; passedAt: string }

/** Pure UI-state decider. Inputs are already-fetched flags. */
export function decideExamGate(args: {
  unitPassDate: string | null
}): ExamGate {
  if (args.unitPassDate) return { state: 'locked-passed', passedAt: args.unitPassDate }
  return { state: 'available' }
}

export async function getUnitPassDate(
  userId: string,
  unitId: string,
): Promise<string | null> {
  const row = await prisma.unitFinalExamPass.findUnique({
    where: { userId_unitId: { userId, unitId } },
    select: { date: true },
  })
  return row?.date ?? null
}

export async function listUnitPasses(
  userId: string,
): Promise<Array<{ unitId: string; date: string }>> {
  const rows = await prisma.unitFinalExamPass.findMany({
    where: { userId },
    select: { unitId: true, date: true },
  })
  return rows
}

/** Idempotent: if a pass already exists for (userId, unitId), keep the original date. */
export async function recordUnitPass(userId: string, unitId: string): Promise<void> {
  const date = beijingIsoDate()
  await prisma.unitFinalExamPass.upsert({
    where: { userId_unitId: { userId, unitId } },
    update: {},
    create: { userId, unitId, date },
  })
}

export type TryRecordUnitPassResult =
  | { ok: true }
  | { ok: false; code: 'UNIT_ALREADY_PASSED' }

/**
 * The (userId, unitId) unique constraint prevents duplicate settlement.
 * Different units may be passed on the same day without a limit.
 */
export async function tryRecordUnitPass(
  userId: string,
  unitId: string,
): Promise<TryRecordUnitPassResult> {
  const date = beijingIsoDate()
  try {
    await prisma.unitFinalExamPass.create({ data: { userId, unitId, date } })
    return { ok: true }
  } catch (err) {
    if (await getUnitPassDate(userId, unitId)) {
      return { ok: false, code: 'UNIT_ALREADY_PASSED' }
    }
    throw err
  }
}

export async function deleteUnitPass(userId: string, unitId: string): Promise<void> {
  await prisma.unitFinalExamPass.deleteMany({ where: { userId, unitId } })
}
