import { z } from "zod"

export const taxInvoiceSortBySchema = z.enum([
  "writeDate",
  "issueDate",
  "counterpartyNameRaw",
  "supplyAmount",
  "totalAmount"
])
export const bankTransactionSortBySchema = z.enum([
  "transactionAt",
  "bankName",
  "summary",
  "depositAmount",
  "withdrawalAmount",
  "signedAmount"
])
export const sortDirSchema = z.enum(["asc", "desc"])

export const taxInvoiceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  organizationId: z.string().trim().min(1).optional(),
  invoiceDirection: z.enum(["sales", "purchase"]).optional(),
  sortBy: taxInvoiceSortBySchema.default("writeDate"),
  sortDir: sortDirSchema.default("desc")
})

export const bankTransactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  organizationId: z.string().trim().min(1).optional(),
  amountKind: z.enum(["all", "deposit", "withdrawal"]).default("all"),
  sortBy: bankTransactionSortBySchema.default("transactionAt"),
  sortDir: sortDirSchema.default("desc")
})

export type TaxInvoiceQuery = z.infer<typeof taxInvoiceQuerySchema>
export type BankTransactionQuery = z.infer<typeof bankTransactionQuerySchema>
export type TaxInvoiceSortBy = z.infer<typeof taxInvoiceSortBySchema>
export type BankTransactionSortBy = z.infer<typeof bankTransactionSortBySchema>
export type SortDir = z.infer<typeof sortDirSchema>
