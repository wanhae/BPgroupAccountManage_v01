import type { Prisma, TaxInvoice } from "@/generated/prisma/client/client"

import { prisma } from "@/lib/db/prisma"

export function insertTaxInvoice(data: Prisma.TaxInvoiceUncheckedCreateInput): Promise<TaxInvoice> {
  return prisma.taxInvoice.create({ data })
}

export function listTaxInvoices(where: Prisma.TaxInvoiceWhereInput = {}): Promise<readonly TaxInvoice[]> {
  return prisma.taxInvoice.findMany({
    where,
    orderBy: { issueDate: "desc" }
  })
}

export function findTaxInvoiceById(id: string): Promise<TaxInvoice | null> {
  return prisma.taxInvoice.findUnique({
    where: { id }
  })
}

export function listTaxInvoiceRowHashes(input: {
  readonly organizationId: string
  readonly rowHashes: readonly string[]
}): Promise<readonly Pick<TaxInvoice, "rowHash">[]> {
  return prisma.taxInvoice.findMany({
    where: {
      organizationId: input.organizationId,
      rowHash: { in: [...input.rowHashes] }
    },
    select: { rowHash: true }
  })
}
