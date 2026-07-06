export type TransactionAnnotationView = {
  readonly tags: readonly string[]
  readonly categoryL1: string | null
  readonly categoryL2: string | null
  readonly cashflowClass: string | null
  readonly memo: string | null
  readonly isIntercompany: boolean
  readonly isRelatedParty: boolean
}

export type PagedTransactionRows<Row> = {
  readonly rows: readonly Row[]
  readonly page: number
  readonly pageSize: number
  readonly totalRows: number
  readonly pageCount: number
}

export type TaxInvoiceTransactionRow = {
  readonly id: string
  readonly sourceType: "tax_invoice"
  readonly organizationId: string
  readonly organizationName: string
  readonly uploadBatchId: string
  readonly writeDate: string
  readonly issueDate: string
  readonly invoiceDirection: "sales" | "purchase"
  readonly counterpartyNameRaw: string
  readonly counterpartyBusinessNumber: string | null
  readonly itemName: string
  readonly supplyAmount: string
  readonly vatAmount: string
  readonly totalAmount: string
  readonly rowHash: string
  readonly annotation: TransactionAnnotationView
}

export type BankTransactionRow = {
  readonly id: string
  readonly sourceType: "bank_transaction"
  readonly organizationId: string
  readonly organizationName: string
  readonly uploadBatchId: string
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
  readonly rowHash: string
  readonly annotation: TransactionAnnotationView
}
