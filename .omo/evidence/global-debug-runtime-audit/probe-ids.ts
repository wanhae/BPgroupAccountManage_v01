import { prisma } from "../../../src/lib/db/prisma"

async function main(): Promise<void> {
  const org = await prisma.organization.findFirstOrThrow({ where: { name: "Upload API Transactions E2E" } })
  const bank = await prisma.bankTransaction.findFirstOrThrow({ where: { organizationId: org.id }, orderBy: { summary: "asc" } })
  const tax = await prisma.taxInvoice.findFirstOrThrow({ where: { organizationId: org.id }, orderBy: { counterpartyNameRaw: "asc" } })
  console.log(JSON.stringify({ organizationId: org.id, bankTransactionId: bank.id, bankSummary: bank.summary, taxInvoiceId: tax.id, taxCounterparty: tax.counterpartyNameRaw }))
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
}).finally(async () => {
  await prisma.$disconnect()
})
