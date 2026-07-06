import { z } from "zod"

export const uploadSourceTypeSchema = z.enum(["tax_invoice", "bank_transaction"])
const rowStatusSchema = z.enum(["new", "duplicate"])

const rowErrorSchema = z.object({
  sheetName: z.string(),
  rowNumber: z.number().int().positive(),
  field: z.string(),
  reason: z.string()
})

const taxPreviewRowSchema = z.object({
  sheetName: z.string(),
  rowNumber: z.number().int().positive(),
  rowHash: z.string().min(1),
  status: rowStatusSchema,
  writeDate: z.string(),
  issueDate: z.string(),
  invoiceDirection: z.enum(["sales", "purchase"]),
  counterpartyNameRaw: z.string(),
  counterpartyBusinessNumber: z.string().nullable(),
  itemName: z.string(),
  supplyAmount: z.string(),
  vatAmount: z.string(),
  totalAmount: z.string()
})

const bankPreviewRowSchema = z.object({
  sheetName: z.string(),
  rowNumber: z.number().int().positive(),
  rowHash: z.string().min(1),
  status: rowStatusSchema,
  transactionAt: z.string(),
  bankName: z.string(),
  accountNumber: z.string(),
  accountAlias: z.string().nullable(),
  depositAmount: z.string(),
  withdrawalAmount: z.string(),
  signedAmount: z.string(),
  balanceAfter: z.string().nullable(),
  summary: z.string(),
  transactionType: z.string().nullable()
})

export const uploadCountsSchema = z.object({
  totalRows: z.number().int().min(0),
  newRows: z.number().int().min(0),
  duplicateRows: z.number().int().min(0),
  errorRows: z.number().int().min(0)
})

export const previewIdSchema = z.string().trim().uuid()

const uploadPreviewArtifactBaseSchema = z.object({
  previewId: previewIdSchema,
  organizationId: z.string().min(1),
  fileName: z.string().min(1),
  fileHash: z.string().min(1),
  createdAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  counts: uploadCountsSchema,
  rowErrors: rowErrorSchema.array()
})

export const uploadPreviewArtifactSchema = z.discriminatedUnion("sourceType", [
  uploadPreviewArtifactBaseSchema.extend({
    sourceType: z.literal("tax_invoice"),
    rows: taxPreviewRowSchema.array()
  }),
  uploadPreviewArtifactBaseSchema.extend({
    sourceType: z.literal("bank_transaction"),
    rows: bankPreviewRowSchema.array()
  })
])

export const confirmRequestSchema = z.object({
  previewId: previewIdSchema
}).strict()

export type UploadSourceType = z.infer<typeof uploadSourceTypeSchema>
export type UploadCounts = z.infer<typeof uploadCountsSchema>
export type UploadPreviewArtifact = z.infer<typeof uploadPreviewArtifactSchema>
export type TaxPreviewRow = z.infer<typeof taxPreviewRowSchema>
export type BankPreviewRow = z.infer<typeof bankPreviewRowSchema>
