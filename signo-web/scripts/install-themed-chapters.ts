import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { installThemedChapters } from '../src/lib/curriculum/installThemedChapters'

const url = process.env.DATABASE_URL ?? 'file:./dev.db'
const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) })
installThemedChapters(db)
  .then((result) => console.log(JSON.stringify(result)))
  .catch((error) => { console.error(error); process.exitCode = 1 })
  .finally(() => db.$disconnect())
