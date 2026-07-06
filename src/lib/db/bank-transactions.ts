import type { BankTransaction, Prisma } from "@/generated/prisma/client/client"

import { prisma } from "@/lib/db/prisma"

export function insertBankTransaction(
  data: Prisma.BankTransactionUncheckedCreateInput
): Promise<BankTransaction> {
  return prisma.bankTransaction.create({ data })
}

export function listBankTransactions(
  where: Prisma.BankTransactionWhereInput = {}
): Promise<readonly BankTransaction[]> {
  return prisma.bankTransaction.findMany({
    where,
    orderBy: { transactionAt: "desc" }
  })
}

export function findBankTransactionById(id: string): Promise<BankTransaction | null> {
  return prisma.bankTransaction.findUnique({
    where: { id }
  })
}

export function listBankTransactionRowHashes(input: {
  readonly organizationId: string
  readonly rowHashes: readonly string[]
}): Promise<readonly Pick<BankTransaction, "rowHash">[]> {
  return prisma.bankTransaction.findMany({
    where: {
      organizationId: input.organizationId,
      rowHash: { in: [...input.rowHashes] }
    },
    select: { rowHash: true }
  })
}
