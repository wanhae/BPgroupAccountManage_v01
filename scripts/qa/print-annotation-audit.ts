import { execFileSync } from "node:child_process"
import { writeFileSync } from "node:fs"

import { bulkApplyTransactionAnnotationTags } from "../../src/lib/db/transaction-annotations"
import { prisma } from "../../src/lib/db/prisma"

const ORGANIZATION_NAME = "Upload API Transactions E2E"
const OUTPUT_PATH = ".omo/evidence/task-7-raw-unchanged.txt"

type RawBankSnapshot = {
  readonly summary: string
  readonly bankName: string
  readonly accountNumber: string
  readonly depositAmount: string
  readonly withdrawalAmount: string
  readonly signedAmount: string
  readonly createdAt: string
}

type RawTaxSnapshot = {
  readonly counterpartyNameRaw: string
  readonly itemName: string
  readonly totalAmount: string
  readonly createdAt: string
}

type PragmaColumn = {
  readonly name: string
}

type FixtureIdentity = {
  readonly organizationIds: readonly string[]
  readonly uploadBatchIds: readonly string[]
  readonly taxInvoiceIds: readonly string[]
  readonly bankTransactionIds: readonly string[]
}

type CleanupReceipt = Readonly<Record<string, number>>

async function main(): Promise<void> {
  runSeedCommand("seed")
  const fixture = await fixtureIdentity()
  const beforeBankRows = await rawBankSnapshot()
  const beforeTaxRows = await rawTaxSnapshot()
  const bankIds = [...fixture.bankTransactionIds]
  await bulkApplyTransactionAnnotationTags({
    sourceType: "bank_transaction",
    sourceIds: bankIds,
    tags: ["감사", "분류완료"]
  })
  const afterBankRows = await rawBankSnapshot()
  const afterTaxRows = await rawTaxSnapshot()
  const bankRawStable = JSON.stringify(beforeBankRows) === JSON.stringify(afterBankRows)
  const taxRawStable = JSON.stringify(beforeTaxRows) === JSON.stringify(afterTaxRows)
  const auditLogs = await prisma.annotationAuditLog.findMany({
    where: { sourceType: "bank_transaction", sourceId: { in: bankIds } },
    orderBy: { createdAt: "asc" },
    select: {
      sourceType: true,
      sourceId: true,
      actor: true,
      fieldName: true,
      beforeValue: true,
      afterValue: true,
      createdAt: true
    }
  })
  const annotations = await prisma.transactionAnnotation.findMany({
    where: { sourceType: "bank_transaction", sourceId: { in: bankIds } },
    orderBy: { sourceId: "asc" },
    select: { sourceType: true, sourceId: true, tags: true }
  })
  const [bankUpdatedAtPresent, taxUpdatedAtPresent] = await Promise.all([
    hasColumn("bank_transactions", "updated_at"),
    hasColumn("tax_invoices", "updated_at")
  ])
  if (!bankRawStable || !taxRawStable) {
    throw new Error("Raw transaction rows changed during annotation audit scenario")
  }
  if (auditLogs.length !== bankIds.length) {
    throw new Error("Annotation audit logs were not created for every bulk-updated bank row")
  }
  const cleanupReceipt = await cleanupFixture(fixture)
  const lines = [
    "Task 7 annotation audit summary",
    `bankRows=${afterBankRows.length}`,
    `taxRows=${afterTaxRows.length}`,
    `bankRawStable=${bankRawStable}`,
    `taxRawStable=${taxRawStable}`,
    `bankRawUpdatedAtColumnPresent=${bankUpdatedAtPresent}`,
    `taxRawUpdatedAtColumnPresent=${taxUpdatedAtPresent}`,
    `annotationCount=${annotations.length}`,
    `auditLogCount=${auditLogs.length}`,
    `rawBankBefore=${JSON.stringify(beforeBankRows)}`,
    `rawBankAfter=${JSON.stringify(afterBankRows)}`,
    `rawTaxBefore=${JSON.stringify(beforeTaxRows)}`,
    `rawTaxAfter=${JSON.stringify(afterTaxRows)}`,
    `annotations=${JSON.stringify(annotations)}`,
    `auditLogs=${JSON.stringify(auditLogs.map((auditLog) => ({ ...auditLog, createdAt: auditLog.createdAt.toISOString() })))}`,
    `cleanup=${JSON.stringify(cleanupReceipt)}`
  ]
  writeFileSync(OUTPUT_PATH, `${lines.join("\n")}\n`, "utf8")
  console.log(lines.join("\n"))
}

async function rawBankSnapshot(): Promise<readonly RawBankSnapshot[]> {
  const rows = await prisma.bankTransaction.findMany({
    where: { organization: { name: ORGANIZATION_NAME } },
    orderBy: { summary: "asc" },
    select: {
      summary: true,
      bankName: true,
      accountNumber: true,
      depositAmount: true,
      withdrawalAmount: true,
      signedAmount: true,
      createdAt: true
    }
  })
  return rows.map((row) => ({
    summary: row.summary,
    bankName: row.bankName,
    accountNumber: row.accountNumber,
    depositAmount: row.depositAmount.toString(),
    withdrawalAmount: row.withdrawalAmount.toString(),
    signedAmount: row.signedAmount.toString(),
    createdAt: row.createdAt.toISOString()
  }))
}

async function rawTaxSnapshot(): Promise<readonly RawTaxSnapshot[]> {
  const rows = await prisma.taxInvoice.findMany({
    where: { organization: { name: ORGANIZATION_NAME } },
    orderBy: { counterpartyNameRaw: "asc" },
    select: {
      counterpartyNameRaw: true,
      itemName: true,
      totalAmount: true,
      createdAt: true
    }
  })
  return rows.map((row) => ({
    counterpartyNameRaw: row.counterpartyNameRaw,
    itemName: row.itemName,
    totalAmount: row.totalAmount.toString(),
    createdAt: row.createdAt.toISOString()
  }))
}

async function fixtureIdentity(): Promise<FixtureIdentity> {
  const organizations = await prisma.organization.findMany({
    where: { name: ORGANIZATION_NAME },
    select: { id: true }
  })
  const organizationIds = organizations.map((organization) => organization.id)
  const [uploadBatches, taxInvoices, bankTransactions] = await Promise.all([
    prisma.uploadBatch.findMany({
      where: { organizationId: { in: organizationIds } },
      select: { id: true }
    }),
    prisma.taxInvoice.findMany({
      where: { organizationId: { in: organizationIds } },
      orderBy: { counterpartyNameRaw: "asc" },
      select: { id: true }
    }),
    prisma.bankTransaction.findMany({
      where: { organizationId: { in: organizationIds } },
      orderBy: { summary: "asc" },
      select: { id: true }
    })
  ])
  return {
    organizationIds,
    uploadBatchIds: uploadBatches.map((uploadBatch) => uploadBatch.id),
    taxInvoiceIds: taxInvoices.map((taxInvoice) => taxInvoice.id),
    bankTransactionIds: bankTransactions.map((bankTransaction) => bankTransaction.id)
  }
}

async function cleanupFixture(fixture: FixtureIdentity): Promise<CleanupReceipt> {
  const annotationWhere = fixtureAnnotationWhere(fixture)
  const auditLogsDeleted = await prisma.annotationAuditLog.deleteMany({ where: annotationWhere })
  const annotationsDeleted = await prisma.transactionAnnotation.deleteMany({ where: annotationWhere })
  const bankRowsDeleted = await prisma.bankTransaction.deleteMany({
    where: { id: { in: [...fixture.bankTransactionIds] } }
  })
  const taxRowsDeleted = await prisma.taxInvoice.deleteMany({
    where: { id: { in: [...fixture.taxInvoiceIds] } }
  })
  const uploadBatchesDeleted = await prisma.uploadBatch.deleteMany({
    where: { id: { in: [...fixture.uploadBatchIds] } }
  })
  const organizationsDeleted = await prisma.organization.deleteMany({
    where: { id: { in: [...fixture.organizationIds] } }
  })
  const [
    remainingAuditLogs,
    remainingAnnotations,
    remainingBankRows,
    remainingTaxRows,
    remainingUploadBatches,
    remainingOrganizations
  ] = await Promise.all([
    prisma.annotationAuditLog.count({ where: annotationWhere }),
    prisma.transactionAnnotation.count({ where: annotationWhere }),
    prisma.bankTransaction.count({ where: { id: { in: [...fixture.bankTransactionIds] } } }),
    prisma.taxInvoice.count({ where: { id: { in: [...fixture.taxInvoiceIds] } } }),
    prisma.uploadBatch.count({ where: { id: { in: [...fixture.uploadBatchIds] } } }),
    prisma.organization.count({ where: { id: { in: [...fixture.organizationIds] } } })
  ])
  return {
    auditLogsDeleted: auditLogsDeleted.count,
    annotationsDeleted: annotationsDeleted.count,
    bankRowsDeleted: bankRowsDeleted.count,
    taxRowsDeleted: taxRowsDeleted.count,
    uploadBatchesDeleted: uploadBatchesDeleted.count,
    organizationsDeleted: organizationsDeleted.count,
    remainingAuditLogs,
    remainingAnnotations,
    remainingBankRows,
    remainingTaxRows,
    remainingUploadBatches,
    remainingOrganizations
  }
}

function fixtureAnnotationWhere(fixture: FixtureIdentity) {
  return {
    OR: [
      { sourceType: "tax_invoice" as const, sourceId: { in: [...fixture.taxInvoiceIds] } },
      { sourceType: "bank_transaction" as const, sourceId: { in: [...fixture.bankTransactionIds] } }
    ]
  }
}

async function hasColumn(tableName: string, columnName: string): Promise<boolean> {
  const columns = await prisma.$queryRaw<PragmaColumn[]>`SELECT name FROM pragma_table_info(${tableName})`
  return columns.some((column) => column.name === columnName)
}

function runSeedCommand(command: "seed" | "reset"): void {
  execFileSync(seedCommand(), seedArgs(command), {
    stdio: "inherit"
  })
}

function seedCommand(): string {
  return process.platform === "win32" ? "cmd.exe" : "npx"
}

function seedArgs(command: "seed" | "reset"): readonly string[] {
  return process.platform === "win32"
    ? ["/c", "npx.cmd", "tsx", "scripts/qa/seed-transactions-e2e.ts", command]
    : ["tsx", "scripts/qa/seed-transactions-e2e.ts", command]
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
