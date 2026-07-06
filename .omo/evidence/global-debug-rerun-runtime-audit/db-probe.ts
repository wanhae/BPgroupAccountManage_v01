import { prisma } from "../../../src/lib/db/prisma"

const command = process.argv[2]

async function main(): Promise<void> {
  if (command === "organizations") {
    const organizations = await prisma.organization.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true }
    })
    console.log(JSON.stringify(organizations, null, 2))
    return
  }

  if (command === "task-counts") {
    const [organizations, uploadBatches, taxInvoices, bankTransactions, annotations, auditLogs] = await Promise.all([
      prisma.organization.count({ where: { OR: [{ id: "org-task-8-full-flow" }, { name: "Task 8 Full Flow" }] } }),
      prisma.uploadBatch.count({ where: { organization: { OR: [{ id: "org-task-8-full-flow" }, { name: "Task 8 Full Flow" }] } } }),
      prisma.taxInvoice.count({ where: { uploadBatch: { organization: { OR: [{ id: "org-task-8-full-flow" }, { name: "Task 8 Full Flow" }] } } } }),
      prisma.bankTransaction.count({ where: { uploadBatch: { organization: { OR: [{ id: "org-task-8-full-flow" }, { name: "Task 8 Full Flow" }] } } } }),
      prisma.transactionAnnotation.count(),
      prisma.annotationAuditLog.count()
    ])
    console.log(JSON.stringify({ organizations, uploadBatches, taxInvoices, bankTransactions, annotations, auditLogs }, null, 2))
    return
  }

  if (command === "all-counts") {
    const [organizations, uploadBatches, taxInvoices, bankTransactions, annotations, auditLogs] = await Promise.all([
      prisma.organization.count(),
      prisma.uploadBatch.count(),
      prisma.taxInvoice.count(),
      prisma.bankTransaction.count(),
      prisma.transactionAnnotation.count(),
      prisma.annotationAuditLog.count()
    ])
    console.log(JSON.stringify({ organizations, uploadBatches, taxInvoices, bankTransactions, annotations, auditLogs }, null, 2))
    return
  }

  if (command === "cleanup-runtime-tax") {
    const batches = await prisma.uploadBatch.findMany({
      where: { fileName: "runtime-tax.xlsx" },
      select: { id: true }
    })
    const batchIds = batches.map((batch) => batch.id)
    await prisma.transactionAnnotation.deleteMany({
      where: { sourceType: "tax_invoice", sourceId: { in: await taxInvoiceIds(batchIds) } }
    })
    await prisma.annotationAuditLog.deleteMany({
      where: { sourceType: "tax_invoice", sourceId: { in: await taxInvoiceIds(batchIds) } }
    })
    await prisma.taxInvoice.deleteMany({ where: { uploadBatchId: { in: batchIds } } })
    await prisma.uploadBatch.deleteMany({ where: { id: { in: batchIds } } })
    console.log(JSON.stringify({ removedRuntimeTaxBatches: batchIds.length }, null, 2))
    return
  }

  throw new Error("Expected command: organizations, task-counts, all-counts, or cleanup-runtime-tax")
}

async function taxInvoiceIds(batchIds: readonly string[]): Promise<string[]> {
  const rows = await prisma.taxInvoice.findMany({
    where: { uploadBatchId: { in: [...batchIds] } },
    select: { id: true }
  })
  return rows.map((row) => row.id)
}

main()
  .finally(async () => {
    await prisma.$disconnect()
  })
