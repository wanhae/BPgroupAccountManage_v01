import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3"
import { PrismaClient } from "@/generated/prisma/client/client"
import { resolveSqliteDatabaseUrl } from "@/lib/db/database-url"

const databaseUrl = resolveSqliteDatabaseUrl(process.env["DATABASE_URL"] ?? "file:./prisma/dev.db")
const adapter = new PrismaBetterSqlite3({ url: databaseUrl })

export const prisma = new PrismaClient({ adapter })
