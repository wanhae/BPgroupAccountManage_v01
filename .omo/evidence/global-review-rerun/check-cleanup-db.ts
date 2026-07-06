import { prisma } from "../../../src/lib/db/prisma"

async function main(): Promise<void> {
  const [orgs, batches] = await Promise.all([
    prisma.organization.count({ where: { OR: [{ id: "org-task-8-full-flow" }, { name: "Task 8 Full Flow" }] } }),
    prisma.uploadBatch.count({
      where: {
        OR: [
          { fileName: "sample-tax.xlsx", sourceType: "tax_invoice" },
          { fileName: "sample-bank.xlsx", sourceType: "bank_transaction" }
        ]
      }
    })
  ])
  console.log(`task8Organizations=${orgs}`)
  console.log(`task8UploadBatches=${batches}`)
}

main().finally(async () => {
  await prisma.$disconnect()
})
