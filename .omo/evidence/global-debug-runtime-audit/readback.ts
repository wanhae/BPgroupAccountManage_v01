import { prisma } from "../../../src/lib/db/prisma"
import { parseSerializedTags } from "../../../src/lib/db/transaction-annotations"

async function main(): Promise<void> {
  const id = process.argv[2]
  const bank = await prisma.bankTransaction.findUniqueOrThrow({ where: { id }, select: { id: true, summary: true, bankName: true, accountNumber: true, memoRaw: true } })
  const annotation = await prisma.transactionAnnotation.findUnique({ where: { sourceType_sourceId: { sourceType: "bank_transaction", sourceId: id } } })
  const audits = await prisma.annotationAuditLog.findMany({ where: { sourceType: "bank_transaction", sourceId: id }, orderBy: { createdAt: "asc" }, select: { fieldName: true, beforeValue: true, afterValue: true } })
  console.log(JSON.stringify({ bank, annotation: annotation ? { sourceType: annotation.sourceType, sourceId: annotation.sourceId, tags: parseSerializedTags(annotation.tags), memo: annotation.memo, categoryL1: annotation.categoryL1, businessNumberOverride: annotation.businessNumberOverride } : null, audits }, null, 2))
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
}).finally(async () => {
  await prisma.$disconnect()
})
