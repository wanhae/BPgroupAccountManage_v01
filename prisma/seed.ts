import { prisma } from "@/lib/db/prisma"

const ORGANIZATIONS = [
  { name: "바이오피아", isConsolidationEntity: true },
  { name: "바이오로지스", isConsolidationEntity: true }
] as const

async function main(): Promise<void> {
  for (const organization of ORGANIZATIONS) {
    await prisma.organization.upsert({
      where: { name: organization.name },
      create: organization,
      update: {
        isConsolidationEntity: organization.isConsolidationEntity,
        isActive: true
      }
    })
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error: unknown) => {
    await prisma.$disconnect()
    throw error
  })
