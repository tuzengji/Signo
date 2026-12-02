import { PrismaClient } from '@/generated/prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { env } from '@/lib/env'

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient; prismaSchemaVersion?: string }
const SCHEMA_VERSION = '2026-10-21-reward-receipts'

function createPrisma() {
  const adapter = new PrismaBetterSqlite3({ url: env().DATABASE_URL })
  return new PrismaClient({ adapter })
}

export const prisma = globalForPrisma.prismaSchemaVersion === SCHEMA_VERSION && globalForPrisma.prisma
  ? globalForPrisma.prisma : createPrisma()

globalForPrisma.prisma = prisma
globalForPrisma.prismaSchemaVersion = SCHEMA_VERSION
