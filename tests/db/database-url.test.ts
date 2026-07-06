import { resolve } from "node:path"

import { describe, expect, it } from "vitest"

import { resolveSqliteDatabaseUrl } from "@/lib/db/database-url"

describe("resolveSqliteDatabaseUrl", () => {
  it("resolves relative sqlite file urls from the package root", () => {
    // Given: a relative Prisma SQLite URL and a caller working directory outside the package.
    const projectRoot = resolve("D:/vibecoding/BPgroupAccountManage_v01")

    // When: the URL is normalized for the Prisma better-sqlite3 adapter.
    const databaseUrl = resolveSqliteDatabaseUrl("file:./prisma/dev.db", projectRoot)

    // Then: every Node process receives the same absolute database file path.
    expect(databaseUrl).toBe(`file:${resolve(projectRoot, "./prisma/dev.db")}`)
  })

  it("leaves absolute sqlite and memory urls unchanged", () => {
    // Given: database URLs that are already process-cwd independent.
    const projectRoot = resolve("D:/vibecoding/BPgroupAccountManage_v01")
    const absoluteUrl = `file:${resolve(projectRoot, "./prisma/dev.db")}`

    // When: the URLs are normalized.
    const normalizedAbsoluteUrl = resolveSqliteDatabaseUrl(absoluteUrl, projectRoot)
    const memoryUrl = resolveSqliteDatabaseUrl(":memory:", projectRoot)

    // Then: existing explicit URLs keep their original contract.
    expect(normalizedAbsoluteUrl).toBe(absoluteUrl)
    expect(memoryUrl).toBe(":memory:")
  })
})
