import type { Prisma, TransactionAnnotation } from "@/generated/prisma/client/client"
import { prisma } from "@/lib/db/prisma"
import { parseSerializedTags } from "@/lib/db/transaction-annotations"
import type {
  BankTransactionQuery,
  BankTransactionSortBy,
  SortDir,
  TaxInvoiceQuery,
  TaxInvoiceSortBy
} from "./transaction-query-schemas"
import type {
  BankTransactionRow,
  PagedTransactionRows,
  TaxInvoiceTransactionRow,
  TransactionAnnotationView
} from "./transaction-query-types"

const emptyAnnotation: TransactionAnnotationView = {
  tags: [],
  categoryL1: null,
  categoryL2: null,
  cashflowClass: null,
  memo: null,
  isIntercompany: false,
  isRelatedParty: false
}

export async function listTaxInvoiceTransactions(
  query: TaxInvoiceQuery
): Promise<PagedTransactionRows<TaxInvoiceTransactionRow>> {
  const where = taxInvoiceWhere(query)
  const [rows, totalRows] = await prisma.$transaction([
    prisma.taxInvoice.findMany({
      where,
      include: { organization: { select: { name: true } } },
      orderBy: taxInvoiceOrderBy(query.sortBy, query.sortDir),
      skip: offset(query),
      take: query.pageSize
    }),
    prisma.taxInvoice.count({ where })
  ])
  const annotations = await annotationBySourceId("tax_invoice", rows.map((row) => row.id))
  return {
    rows: rows.map((row) => ({
      id: row.id,
      sourceType: "tax_invoice",
      organizationId: row.organizationId,
      organizationName: row.organization.name,
      uploadBatchId: row.uploadBatchId,
      writeDate: row.writeDate.toISOString(),
      issueDate: row.issueDate.toISOString(),
      invoiceDirection: row.invoiceDirection,
      counterpartyNameRaw: row.counterpartyNameRaw,
      counterpartyBusinessNumber: row.counterpartyBusinessNumber,
      itemName: row.itemName,
      supplyAmount: row.supplyAmount.toString(),
      vatAmount: row.vatAmount.toString(),
      totalAmount: row.totalAmount.toString(),
      rowHash: row.rowHash,
      annotation: annotationView(annotations.get(row.id))
    })),
    ...pageMeta(query, totalRows)
  }
}

export async function listBankTransactionRows(
  query: BankTransactionQuery
): Promise<PagedTransactionRows<BankTransactionRow>> {
  const where = bankTransactionWhere(query)
  const [rows, totalRows] = await prisma.$transaction([
    prisma.bankTransaction.findMany({
      where,
      include: { organization: { select: { name: true } } },
      orderBy: bankTransactionOrderBy(query.sortBy, query.sortDir),
      skip: offset(query),
      take: query.pageSize
    }),
    prisma.bankTransaction.count({ where })
  ])
  const annotations = await annotationBySourceId("bank_transaction", rows.map((row) => row.id))
  return {
    rows: rows.map((row) => ({
      id: row.id,
      sourceType: "bank_transaction",
      organizationId: row.organizationId,
      organizationName: row.organization.name,
      uploadBatchId: row.uploadBatchId,
      transactionAt: row.transactionAt.toISOString(),
      bankName: row.bankName,
      accountNumber: row.accountNumber,
      accountAlias: row.accountAlias,
      depositAmount: row.depositAmount.toString(),
      withdrawalAmount: row.withdrawalAmount.toString(),
      signedAmount: row.signedAmount.toString(),
      balanceAfter: row.balanceAfter?.toString() ?? null,
      summary: row.summary,
      transactionType: row.transactionType,
      rowHash: row.rowHash,
      annotation: annotationView(annotations.get(row.id))
    })),
    ...pageMeta(query, totalRows)
  }
}

function taxInvoiceWhere(query: TaxInvoiceQuery): Prisma.TaxInvoiceWhereInput {
  const searchWhere =
    query.search === undefined || query.search.length === 0
      ? {}
      : {
          OR: [
            { counterpartyNameRaw: { contains: query.search } },
            { counterpartyBusinessNumber: { contains: query.search } },
            { itemName: { contains: query.search } }
          ]
        }
  return {
    ...searchWhere,
    ...(query.organizationId === undefined ? {} : { organizationId: query.organizationId }),
    ...(query.invoiceDirection === undefined ? {} : { invoiceDirection: query.invoiceDirection })
  }
}

function bankTransactionWhere(query: BankTransactionQuery): Prisma.BankTransactionWhereInput {
  const searchWhere =
    query.search === undefined || query.search.length === 0
      ? {}
      : {
          OR: [
            { bankName: { contains: query.search } },
            { accountNumber: { contains: query.search } },
            { accountAlias: { contains: query.search } },
            { summary: { contains: query.search } },
            { transactionType: { contains: query.search } }
          ]
        }
  return {
    ...searchWhere,
    ...(query.organizationId === undefined ? {} : { organizationId: query.organizationId }),
    ...amountKindWhere(query)
  }
}

function amountKindWhere(query: BankTransactionQuery): Prisma.BankTransactionWhereInput {
  switch (query.amountKind) {
    case "all":
      return {}
    case "deposit":
      return { depositAmount: { gt: 0 } }
    case "withdrawal":
      return { withdrawalAmount: { gt: 0 } }
  }
}

function taxInvoiceOrderBy(
  sortBy: TaxInvoiceSortBy,
  sortDir: SortDir
): Prisma.TaxInvoiceOrderByWithRelationInput {
  switch (sortBy) {
    case "writeDate":
      return { writeDate: sortDir }
    case "issueDate":
      return { issueDate: sortDir }
    case "counterpartyNameRaw":
      return { counterpartyNameRaw: sortDir }
    case "supplyAmount":
      return { supplyAmount: sortDir }
    case "totalAmount":
      return { totalAmount: sortDir }
  }
}

function bankTransactionOrderBy(
  sortBy: BankTransactionSortBy,
  sortDir: SortDir
): Prisma.BankTransactionOrderByWithRelationInput {
  switch (sortBy) {
    case "transactionAt":
      return { transactionAt: sortDir }
    case "bankName":
      return { bankName: sortDir }
    case "summary":
      return { summary: sortDir }
    case "depositAmount":
      return { depositAmount: sortDir }
    case "withdrawalAmount":
      return { withdrawalAmount: sortDir }
    case "signedAmount":
      return { signedAmount: sortDir }
  }
}

async function annotationBySourceId(
  sourceType: "tax_invoice" | "bank_transaction",
  sourceIds: readonly string[]
): Promise<ReadonlyMap<string, TransactionAnnotation>> {
  if (sourceIds.length === 0) {
    return new Map<string, TransactionAnnotation>()
  }
  const annotations = await prisma.transactionAnnotation.findMany({
    where: {
      sourceType,
      sourceId: { in: [...sourceIds] }
    }
  })
  return new Map(annotations.map((annotation) => [annotation.sourceId, annotation]))
}

function annotationView(annotation: TransactionAnnotation | undefined): TransactionAnnotationView {
  if (annotation === undefined) {
    return emptyAnnotation
  }
  return {
    tags: parseSerializedTags(annotation.tags),
    categoryL1: annotation.categoryL1,
    categoryL2: annotation.categoryL2,
    cashflowClass: annotation.cashflowClass,
    memo: annotation.memo,
    isIntercompany: annotation.isIntercompany,
    isRelatedParty: annotation.isRelatedParty
  }
}

function offset(query: { readonly page: number; readonly pageSize: number }): number {
  return (query.page - 1) * query.pageSize
}

function pageMeta(
  query: { readonly page: number; readonly pageSize: number },
  totalRows: number
): Omit<PagedTransactionRows<never>, "rows"> {
  return {
    page: query.page,
    pageSize: query.pageSize,
    totalRows,
    pageCount: Math.max(1, Math.ceil(totalRows / query.pageSize))
  }
}
