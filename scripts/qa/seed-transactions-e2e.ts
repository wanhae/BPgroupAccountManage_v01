import { prisma } from "../../src/lib/db/prisma"

const ORGANIZATION_NAME = "Upload API Transactions E2E"

type FixtureSourceIds = {
  readonly taxInvoiceIds: readonly string[]
  readonly bankTransactionIds: readonly string[]
}

async function main(): Promise<void> {
  const command = process.argv[2]
  switch (command) {
    case "seed":
      await resetTransactionsE2eState()
      await seedTransactionsE2eRows()
      return
    case "reset":
      await resetTransactionsE2eState()
      return
    default:
      throw new Error("Expected command: seed or reset")
  }
}

async function resetTransactionsE2eState(): Promise<void> {
  const fixtureSourceIds = await findFixtureSourceIds()
  const taxInvoiceIds = [...fixtureSourceIds.taxInvoiceIds]
  const bankTransactionIds = [...fixtureSourceIds.bankTransactionIds]
  await prisma.annotationAuditLog.deleteMany({
    where: {
      OR: [
        { sourceType: "tax_invoice", sourceId: { in: taxInvoiceIds } },
        { sourceType: "bank_transaction", sourceId: { in: bankTransactionIds } }
      ]
    }
  })
  await prisma.transactionAnnotation.deleteMany({
    where: {
      OR: [
        { sourceType: "tax_invoice", sourceId: { in: taxInvoiceIds } },
        { sourceType: "bank_transaction", sourceId: { in: bankTransactionIds } }
      ]
    }
  })
  await prisma.bankTransaction.deleteMany({ where: { organization: { name: ORGANIZATION_NAME } } })
  await prisma.taxInvoice.deleteMany({ where: { organization: { name: ORGANIZATION_NAME } } })
  await prisma.uploadBatch.deleteMany({ where: { organization: { name: ORGANIZATION_NAME } } })
  await prisma.organization.deleteMany({ where: { name: ORGANIZATION_NAME } })
}

async function findFixtureSourceIds(): Promise<FixtureSourceIds> {
  const [taxInvoices, bankTransactions] = await Promise.all([
    prisma.taxInvoice.findMany({
      select: { id: true },
      where: { organization: { name: ORGANIZATION_NAME } }
    }),
    prisma.bankTransaction.findMany({
      select: { id: true },
      where: { organization: { name: ORGANIZATION_NAME } }
    })
  ])
  return {
    taxInvoiceIds: taxInvoices.map((taxInvoice) => taxInvoice.id),
    bankTransactionIds: bankTransactions.map((bankTransaction) => bankTransaction.id)
  }
}

async function seedTransactionsE2eRows(): Promise<void> {
  const organization = await prisma.organization.create({
    data: {
      name: ORGANIZATION_NAME,
      isConsolidationEntity: true
    }
  })
  const taxBatch = await prisma.uploadBatch.create({
    data: {
      organizationId: organization.id,
      sourceType: "tax_invoice",
      fileName: "table-tax.xlsx",
      fileHash: `e2e-tax-${crypto.randomUUID()}`,
      uploadedBy: "e2e",
      status: "imported",
      totalRows: 2,
      insertedRows: 2,
      duplicateRows: 0,
      errorRows: 0
    }
  })
  const bankBatch = await prisma.uploadBatch.create({
    data: {
      organizationId: organization.id,
      sourceType: "bank_transaction",
      fileName: "table-bank.xlsx",
      fileHash: `e2e-bank-${crypto.randomUUID()}`,
      uploadedBy: "e2e",
      status: "imported",
      totalRows: 2,
      insertedRows: 2,
      duplicateRows: 0,
      errorRows: 0
    }
  })
  const taxInvoice = await prisma.taxInvoice.create({
    data: {
      uploadBatchId: taxBatch.id,
      organizationId: organization.id,
      writeDate: new Date("2026-01-05T00:00:00.000Z"),
      issueDate: new Date("2026-01-06T00:00:00.000Z"),
      invoiceDirection: "sales",
      counterpartyNameRaw: "Alpha <script>alert(1)</script>",
      counterpartyBusinessNumber: "1234567890",
      itemName: "Consulting",
      supplyAmount: "1000",
      vatAmount: "100",
      totalAmount: "1100",
      rowHash: `e2e-tax-alpha-${crypto.randomUUID()}`
    }
  })
  await prisma.taxInvoice.create({
    data: {
      uploadBatchId: taxBatch.id,
      organizationId: organization.id,
      writeDate: new Date("2026-01-07T00:00:00.000Z"),
      issueDate: new Date("2026-01-08T00:00:00.000Z"),
      invoiceDirection: "purchase",
      counterpartyNameRaw: "Beta Materials",
      counterpartyBusinessNumber: null,
      itemName: "Parts",
      supplyAmount: "2000",
      vatAmount: "200",
      totalAmount: "2200",
      rowHash: `e2e-tax-beta-${crypto.randomUUID()}`
    }
  })
  await prisma.bankTransaction.create({
    data: {
      uploadBatchId: bankBatch.id,
      organizationId: organization.id,
      transactionAt: new Date("2026-01-08T10:30:00.000Z"),
      bankName: "Bank A",
      accountNumber: "111-222",
      accountAlias: "Main",
      depositAmount: "0",
      withdrawalAmount: "2200",
      signedAmount: "-2200",
      balanceAfter: "8800",
      summary: "Vendor payout",
      transactionType: "withdrawal",
      rowHash: `e2e-bank-vendor-${crypto.randomUUID()}`
    }
  })
  await prisma.bankTransaction.create({
    data: {
      uploadBatchId: bankBatch.id,
      organizationId: organization.id,
      transactionAt: new Date("2026-01-09T11:30:00.000Z"),
      bankName: "Bank A",
      accountNumber: "111-222",
      accountAlias: "Main",
      depositAmount: "3300",
      withdrawalAmount: "0",
      signedAmount: "3300",
      balanceAfter: "12100",
      summary: "Customer deposit",
      transactionType: "deposit",
      rowHash: `e2e-bank-customer-${crypto.randomUUID()}`
    }
  })
  await prisma.transactionAnnotation.create({
    data: {
      sourceType: "tax_invoice",
      sourceId: taxInvoice.id,
      tags: "[\"review\",\"raw-safe\"]",
      categoryL1: "Revenue",
      memo: "Rendered as text"
    }
  })
}

main()
  .catch((error: unknown) => {
    if (error instanceof Error) {
      console.error(error.message)
      process.exitCode = 1
      return
    }
    throw error
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
