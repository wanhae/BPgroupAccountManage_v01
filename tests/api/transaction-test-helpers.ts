import { prisma } from "@/lib/db/prisma"

export type TransactionListResponse<Row> = {
  readonly rows: readonly Row[]
  readonly page: number
  readonly pageSize: number
  readonly totalRows: number
  readonly pageCount: number
}

export type TaxInvoiceRow = {
  readonly id: string
  readonly sourceType: "tax_invoice"
  readonly organizationName: string
  readonly writeDate: string
  readonly issueDate: string
  readonly invoiceDirection: "sales" | "purchase"
  readonly counterpartyNameRaw: string
  readonly counterpartyBusinessNumber: string | null
  readonly itemName: string
  readonly supplyAmount: string
  readonly vatAmount: string
  readonly totalAmount: string
  readonly annotation: {
    readonly tags: readonly string[]
    readonly categoryL1: string | null
    readonly categoryL2: string | null
    readonly cashflowClass: string | null
    readonly memo: string | null
  }
}

export type BankTransactionRow = {
  readonly id: string
  readonly sourceType: "bank_transaction"
  readonly organizationName: string
  readonly transactionAt: string
  readonly bankName: string
  readonly accountNumber: string
  readonly accountAlias: string | null
  readonly depositAmount: string
  readonly withdrawalAmount: string
  readonly signedAmount: string
  readonly balanceAfter: string | null
  readonly summary: string
  readonly transactionType: string | null
  readonly annotation: {
    readonly tags: readonly string[]
    readonly categoryL1: string | null
    readonly categoryL2: string | null
    readonly cashflowClass: string | null
    readonly memo: string | null
  }
}

export async function readJson<T>(response: Response): Promise<T> {
  return response.json()
}

export async function seedTransactionRows(): Promise<{
  readonly taxInvoiceId: string
  readonly bankTransactionId: string
}> {
  const organization = await prisma.organization.create({
    data: {
      name: "Upload API Transactions",
      isConsolidationEntity: true
    }
  })
  const taxBatch = await createBatch(organization.id, "tax_invoice", "transactions-tax.xlsx")
  const bankBatch = await createBatch(organization.id, "bank_transaction", "transactions-bank.xlsx")
  const taxInvoice = await prisma.taxInvoice.create({
    data: {
      uploadBatchId: taxBatch.id,
      organizationId: organization.id,
      writeDate: new Date("2026-01-05T00:00:00.000Z"),
      issueDate: new Date("2026-01-06T00:00:00.000Z"),
      invoiceDirection: "sales",
      counterpartyNameRaw: "Alpha <script>alert(1)</script>",
      counterpartyBusinessNumber: "1234567890",
      itemName: "Consulting",
      supplyAmount: "1000",
      vatAmount: "100",
      totalAmount: "1100",
      rowHash: `tax-alpha-${crypto.randomUUID()}`
    }
  })
  await prisma.taxInvoice.create({
    data: {
      uploadBatchId: taxBatch.id,
      organizationId: organization.id,
      writeDate: new Date("2026-01-07T00:00:00.000Z"),
      issueDate: new Date("2026-01-08T00:00:00.000Z"),
      invoiceDirection: "purchase",
      counterpartyNameRaw: "Beta Materials",
      counterpartyBusinessNumber: null,
      itemName: "Parts",
      supplyAmount: "2000",
      vatAmount: "200",
      totalAmount: "2200",
      rowHash: `tax-beta-${crypto.randomUUID()}`
    }
  })
  const bankTransaction = await prisma.bankTransaction.create({
    data: {
      uploadBatchId: bankBatch.id,
      organizationId: organization.id,
      transactionAt: new Date("2026-01-08T10:30:00.000Z"),
      bankName: "Bank A",
      accountNumber: "111-222",
      accountAlias: "Main",
      depositAmount: "0",
      withdrawalAmount: "2200",
      signedAmount: "-2200",
      balanceAfter: "8800",
      summary: "Vendor payout",
      transactionType: "withdrawal",
      rowHash: `bank-vendor-${crypto.randomUUID()}`
    }
  })
  await prisma.bankTransaction.create({
    data: {
      uploadBatchId: bankBatch.id,
      organizationId: organization.id,
      transactionAt: new Date("2026-01-09T11:30:00.000Z"),
      bankName: "Bank A",
      accountNumber: "111-222",
      accountAlias: "Main",
      depositAmount: "3300",
      withdrawalAmount: "0",
      signedAmount: "3300",
      balanceAfter: "12100",
      summary: "Customer deposit",
      transactionType: "deposit",
      rowHash: `bank-customer-${crypto.randomUUID()}`
    }
  })
  await prisma.transactionAnnotation.create({
    data: {
      sourceType: "tax_invoice",
      sourceId: taxInvoice.id,
      tags: "[\"review\",\"raw-safe\"]",
      categoryL1: "Revenue",
      memo: "Rendered as text"
    }
  })
  return {
    taxInvoiceId: taxInvoice.id,
    bankTransactionId: bankTransaction.id
  }
}

function createBatch(
  organizationId: string,
  sourceType: "tax_invoice" | "bank_transaction",
  fileName: string
) {
  return prisma.uploadBatch.create({
    data: {
      organizationId,
      sourceType,
      fileName,
      fileHash: `${sourceType}-${crypto.randomUUID()}`,
      uploadedBy: "test",
      status: "imported",
      totalRows: 2,
      insertedRows: 2,
      duplicateRows: 0,
      errorRows: 0
    }
  })
}
