import { afterEach, beforeAll, describe, expect, it } from "vitest"

import { InvoiceDirection } from "@/generated/prisma/client/client"
import { prisma } from "@/lib/db/prisma"

const ORGANIZATION_NAMES = ["바이오피아", "바이오로지스"] as const
const SCHEMA_TEST_UPLOADED_BY = "schema-test"

beforeAll(async () => {
  await ensureSeedOrganizations()
  await resetSchemaTestState()
})

afterEach(async () => {
  await resetSchemaTestState()
})

describe("database schema", () => {
  it("finds the seeded organizations when unrelated QA fixture data is present", async () => {
    // Given: the seeded organizations exist alongside unrelated local QA data.
    const unrelatedOrganizationName = `Schema Dirty Probe ${crypto.randomUUID()}`
    await prisma.organization.create({
      data: {
        name: unrelatedOrganizationName,
        isConsolidationEntity: true
      }
    })

    try {
      const organizations = await prisma.organization.findMany({
        where: { name: { in: [...ORGANIZATION_NAMES] } },
        orderBy: { name: "asc" },
        select: { name: true }
      })

      // When: the schema test reads only the seed organizations it owns.
      const names = organizations.map((organization) => organization.name)

      // Then: both plan-specified seed organizations are present exactly once.
      expect(names).toHaveLength(2)
      expect(names).toEqual(expect.arrayContaining([...ORGANIZATION_NAMES]))
    } finally {
      await prisma.organization.deleteMany({ where: { name: unrelatedOrganizationName } })
    }
  })

  it("has exactly the seeded organizations within the scoped seed fixture", async () => {
    // Given: the Todo 2 seed organizations have been loaded for this suite.
    const organizations = await prisma.organization.findMany({
      where: { name: { in: [...ORGANIZATION_NAMES] } },
      orderBy: { name: "asc" },
      select: { name: true }
    })

    // When: the organization names are read through Prisma with a scoped fixture query.
    const names = organizations.map((organization) => organization.name)

    // Then: only the two plan-specified organizations are present in the seed fixture.
    expect(names).toHaveLength(2)
    expect(names).toEqual(expect.arrayContaining([...ORGANIZATION_NAMES]))
  })

  it("rejects duplicate tax invoice row hashes for the same organization", async () => {
    // Given: a seeded organization and one upload batch.
    const organization = await prisma.organization.findFirstOrThrow({
      where: { name: ORGANIZATION_NAMES[0] }
    })
    const uploadBatch = await prisma.uploadBatch.create({
      data: {
        organizationId: organization.id,
        sourceType: "tax_invoice",
        fileName: "schema-test.xlsx",
        fileHash: `schema-test-${crypto.randomUUID()}`,
        uploadedBy: "schema-test",
        status: "imported",
        totalRows: 1,
        insertedRows: 1,
        duplicateRows: 0,
        errorRows: 0
      }
    })
    const rowHash = `duplicate-row-${crypto.randomUUID()}`
    const invoice = {
      uploadBatchId: uploadBatch.id,
      organizationId: organization.id,
      issueDate: new Date("2026-01-02T00:00:00.000Z"),
      writeDate: new Date("2026-01-01T00:00:00.000Z"),
      invoiceDirection: InvoiceDirection.sales,
      counterpartyNameRaw: "테스트 거래처",
      counterpartyBusinessNumber: "123-45-67890",
      itemName: "테스트 품목",
      supplyAmount: "1000",
      vatAmount: "100",
      totalAmount: "1100",
      rowHash
    }

    // When: the same row hash is inserted twice for the organization.
    await prisma.taxInvoice.create({ data: invoice })
    const duplicateInsert = prisma.taxInvoice.create({ data: invoice })

    // Then: SQLite enforces the organization-scoped duplicate guard.
    await expect(duplicateInsert).rejects.toMatchObject({ code: "P2002" })
  })

  it("rejects duplicate bank transaction row hashes for the same organization", async () => {
    // Given: a seeded organization and one bank upload batch.
    const organization = await prisma.organization.findFirstOrThrow({
      where: { name: ORGANIZATION_NAMES[0] }
    })
    const uploadBatch = await prisma.uploadBatch.create({
      data: {
        organizationId: organization.id,
        sourceType: "bank_transaction",
        fileName: "bank-schema-test.xlsx",
        fileHash: `bank-schema-test-${crypto.randomUUID()}`,
        uploadedBy: "schema-test",
        status: "imported",
        totalRows: 1,
        insertedRows: 1,
        duplicateRows: 0,
        errorRows: 0
      }
    })
    const rowHash = `duplicate-bank-row-${crypto.randomUUID()}`
    const transaction = {
      uploadBatchId: uploadBatch.id,
      organizationId: organization.id,
      transactionAt: new Date("2026-01-03T00:00:00.000Z"),
      bankName: "테스트은행",
      accountNumber: "100-200-300",
      accountName: "테스트 계좌",
      depositAmount: "5000",
      withdrawalAmount: "0",
      signedAmount: "5000",
      balanceAfter: "15000",
      summary: "테스트 입금",
      transactionType: "입금",
      rowHash
    }

    // When: the same row hash is inserted twice for the organization.
    await prisma.bankTransaction.create({ data: transaction })
    const duplicateInsert = prisma.bankTransaction.create({ data: transaction })

    // Then: SQLite enforces the organization-scoped duplicate guard.
    await expect(duplicateInsert).rejects.toMatchObject({ code: "P2002" })
  })
})

async function ensureSeedOrganizations(): Promise<void> {
  for (const name of ORGANIZATION_NAMES) {
    await prisma.organization.upsert({
      where: { name },
      create: {
        name,
        isConsolidationEntity: true
      },
      update: {
        isConsolidationEntity: true,
        isActive: true
      }
    })
  }
}

async function resetSchemaTestState(): Promise<void> {
  const batches = await prisma.uploadBatch.findMany({
    where: { uploadedBy: SCHEMA_TEST_UPLOADED_BY },
    select: { id: true }
  })
  const batchIds = batches.map((batch) => batch.id)
  if (batchIds.length === 0) {
    return
  }
  await prisma.bankTransaction.deleteMany({ where: { uploadBatchId: { in: batchIds } } })
  await prisma.taxInvoice.deleteMany({ where: { uploadBatchId: { in: batchIds } } })
  await prisma.uploadBatch.deleteMany({ where: { id: { in: batchIds } } })
}
