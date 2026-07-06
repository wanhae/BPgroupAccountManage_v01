import { mkdirSync, rmSync } from "node:fs"
import { resolve } from "node:path"

import { parseSerializedTags } from "../../src/lib/db/transaction-annotations"
import { prisma } from "../../src/lib/db/prisma"

const evidenceDir = resolve(".omo/evidence")
const previewDir = resolve(".data/upload-previews")
const taskFileNames = ["sample-tax.xlsx", "sample-bank.xlsx"] as const
const taskOrganizationId = "org-task-8-full-flow"
const taskOrganizationName = "Task 8 Full Flow"
const taxFixtureCounterparties = ["Alpha Co", "Beta Co"] as const
const bankFixtureSummaries = ["Customer deposit", "Vendor payout"] as const

type Command = "prepare" | "assert" | "cleanup"
type TaskBatch = {
  readonly id: string
  readonly sourceType: "tax_invoice" | "bank_transaction"
}

async function main(): Promise<void> {
  const command = parseCommand(process.argv[2])
  switch (command) {
    case "prepare":
      await prepareFullFlow()
      return
    case "assert":
      await assertFullFlow()
      return
    case "cleanup":
      await cleanupFullFlow()
      return
  }
}

async function prepareFullFlow(): Promise<void> {
  mkdirSync(evidenceDir, { recursive: true })
  rmSync(previewDir, { recursive: true, force: true })
  await cleanupFullFlow()
  await ensureFullFlowOrganization()
  console.log("prepared Task 8 upload fixture state")
}

async function assertFullFlow(): Promise<void> {
  const taskBatches = await findTaskBatches()
  const taxBatchIds = taskBatches.filter((batch) => batch.sourceType === "tax_invoice").map((batch) => batch.id)
  const bankBatchIds = taskBatches.filter((batch) => batch.sourceType === "bank_transaction").map((batch) => batch.id)
  const [taxRows, bankRows, uploadBatches] = await Promise.all([
    prisma.taxInvoice.findMany({
      select: { id: true, counterpartyNameRaw: true },
      where: { uploadBatchId: { in: taxBatchIds } },
      orderBy: { counterpartyNameRaw: "asc" }
    }),
    prisma.bankTransaction.findMany({
      select: { id: true, summary: true },
      where: { uploadBatchId: { in: bankBatchIds } },
      orderBy: { summary: "asc" }
    }),
    prisma.uploadBatch.findMany({
      select: { sourceType: true, insertedRows: true, duplicateRows: true, errorRows: true },
      where: { id: { in: taskBatches.map((batch) => batch.id) } },
      orderBy: { uploadedAt: "asc" }
    })
  ])

  assertSameValues(
    taxRows.map((row) => row.counterpartyNameRaw),
    taxFixtureCounterparties,
    "tax fixture counterparties"
  )
  assertSameValues(
    bankRows.map((row) => row.summary),
    bankFixtureSummaries,
    "bank fixture summaries"
  )
  assertCondition(uploadBatches.length === 2, `expected 2 import batches, found ${uploadBatches.length}`)
  assertCondition(
    uploadBatches.every((batch) => batch.insertedRows === 2 && batch.duplicateRows === 0 && batch.errorRows === 0),
    "expected only successful tax and bank import batches"
  )

  const bankIds = bankRows.map((row) => row.id)
  const [annotations, auditLogCount] = await Promise.all([
    prisma.transactionAnnotation.findMany({
      where: { sourceType: "bank_transaction", sourceId: { in: bankIds } },
      orderBy: { updatedAt: "asc" }
    }),
    prisma.annotationAuditLog.count({
      where: { sourceType: "bank_transaction", sourceId: { in: bankIds }, fieldName: "tags" }
    })
  ])
  const tagSets = annotations.map((annotation) => parseSerializedTags(annotation.tags))
  assertCondition(annotations.length === 2, `expected 2 bank annotations, found ${annotations.length}`)
  assertCondition(auditLogCount >= 3, `expected at least 3 bank tag audit logs, found ${auditLogCount}`)
  assertCondition(
    tagSets.some((tags) => tags.includes("검토") && tags.includes("urgent")),
    "expected one bank row to retain single-edit tags"
  )
  assertCondition(
    tagSets.every((tags) => tags.includes("분류완료")),
    "expected bulk tag to be present on both bank rows"
  )

  console.log("full-flow assertions passed")
  console.log(`taxRows=${taxRows.map((row) => row.counterpartyNameRaw).join("|")}`)
  console.log(`bankRows=${bankRows.map((row) => row.summary).join("|")}`)
  console.log(`uploadBatches=${uploadBatches.map((batch) => `${batch.sourceType}:${batch.insertedRows}`).join("|")}`)
  console.log(`bankAnnotations=${tagSets.map((tags) => tags.join("+")).join("|")}`)
  console.log(`bankTagAuditLogs=${auditLogCount}`)
}

async function cleanupFullFlow(): Promise<void> {
  rmSync(previewDir, { recursive: true, force: true })
  const taskBatches = await findTaskBatches()
  if (taskBatches.length > 0) {
    const taskBatchIds = taskBatches.map((batch) => batch.id)

    const [taxRows, bankRows] = await Promise.all([
      prisma.taxInvoice.findMany({ select: { id: true }, where: { uploadBatchId: { in: taskBatchIds } } }),
      prisma.bankTransaction.findMany({ select: { id: true }, where: { uploadBatchId: { in: taskBatchIds } } })
    ])
    const taxIds = taxRows.map((row) => row.id)
    const bankIds = bankRows.map((row) => row.id)

    await prisma.annotationAuditLog.deleteMany({
      where: {
        OR: [
          { sourceType: "tax_invoice", sourceId: { in: taxIds } },
          { sourceType: "bank_transaction", sourceId: { in: bankIds } }
        ]
      }
    })
    await prisma.transactionAnnotation.deleteMany({
      where: {
        OR: [
          { sourceType: "tax_invoice", sourceId: { in: taxIds } },
          { sourceType: "bank_transaction", sourceId: { in: bankIds } }
        ]
      }
    })
    await prisma.bankTransaction.deleteMany({ where: { uploadBatchId: { in: taskBatchIds } } })
    await prisma.taxInvoice.deleteMany({ where: { uploadBatchId: { in: taskBatchIds } } })
    await prisma.uploadBatch.deleteMany({ where: { id: { in: taskBatchIds } } })
  }
  await prisma.organization.deleteMany({ where: taskOrganizationWhere() })
  console.log("cleanup removed Task 8 full-flow fixtures and preview artifacts")
}

async function ensureFullFlowOrganization(): Promise<void> {
  await prisma.organization.upsert({
    where: { id: taskOrganizationId },
    create: {
      id: taskOrganizationId,
      name: taskOrganizationName,
      isConsolidationEntity: true,
      isActive: true
    },
    update: {
      name: taskOrganizationName,
      isConsolidationEntity: true,
      isActive: true
    }
  })
}

async function findTaskBatches(): Promise<readonly TaskBatch[]> {
  const organizationIds = await findTaskOrganizationIds()
  if (organizationIds.length === 0) {
    return []
  }

  return prisma.uploadBatch.findMany({
    select: { id: true, sourceType: true },
    where: {
      organizationId: { in: [...organizationIds] },
      OR: [
        { fileName: taskFileNames[0], sourceType: "tax_invoice" },
        { fileName: taskFileNames[1], sourceType: "bank_transaction" }
      ]
    }
  })
}

async function findTaskOrganizationIds(): Promise<readonly string[]> {
  const organizations = await prisma.organization.findMany({
    select: { id: true },
    where: taskOrganizationWhere()
  })
  return organizations.map((organization) => organization.id)
}

function taskOrganizationWhere() {
  return {
    OR: [{ id: taskOrganizationId }, { name: taskOrganizationName }]
  }
}

function parseCommand(rawCommand: string | undefined): Command {
  if (rawCommand === "prepare" || rawCommand === "assert" || rawCommand === "cleanup") {
    return rawCommand
  }
  throw new Error("Expected command: prepare, assert, or cleanup")
}

function assertCondition(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message)
  }
}

function assertSameValues(actual: readonly string[], expected: readonly string[], label: string): void {
  const actualValues = [...actual].sort()
  const expectedValues = [...expected].sort()
  assertCondition(
    actualValues.length === expectedValues.length && actualValues.every((value, index) => value === expectedValues[index]),
    `expected ${label} ${expectedValues.join("|")}, found ${actualValues.join("|")}`
  )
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
