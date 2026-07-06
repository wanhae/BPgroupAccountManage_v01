import { prisma } from "@/lib/db/prisma"

async function main(): Promise<void> {
  const [organizations, uploadBatchCount, taxInvoiceCount, bankTransactionCount, annotationCount] =
    await Promise.all([
    prisma.organization.findMany({
      orderBy: { name: "asc" },
      select: { name: true, isConsolidationEntity: true, isActive: true }
    }),
    prisma.uploadBatch.count(),
    prisma.taxInvoice.count(),
    prisma.bankTransaction.count(),
    prisma.transactionAnnotation.count()
  ])

  console.log("Organizations:")
  for (const organization of organizations) {
    console.log(
      `- ${organization.name} consolidation=${organization.isConsolidationEntity} active=${organization.isActive}`
    )
  }

  console.log("Counts:")
  console.log(`- upload_batches=${uploadBatchCount}`)
  console.log(`- tax_invoices=${taxInvoiceCount}`)
  console.log(`- bank_transactions=${bankTransactionCount}`)
  console.log(`- transaction_annotations=${annotationCount}`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error: unknown) => {
    await prisma.$disconnect()
    throw error
  })
