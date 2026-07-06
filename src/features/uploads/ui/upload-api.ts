"use client"

import { z } from "zod"

export const uploadSourceTypes = ["tax_invoice", "bank_transaction"] as const
export type UploadSourceType = (typeof uploadSourceTypes)[number]

export type OrganizationOption = Readonly<{
  id: string
  name: string
}>

const uploadSourceTypeSchema = z.enum(uploadSourceTypes)
const rowStatusSchema = z.enum(["new", "duplicate"])

const uploadCountsSchema = z.object({
  totalRows: z.number().int().min(0),
  newRows: z.number().int().min(0),
  duplicateRows: z.number().int().min(0),
  errorRows: z.number().int().min(0)
})

const confirmCountsSchema = z.object({
  totalRows: z.number().int().min(0),
  insertedRows: z.number().int().min(0),
  duplicateRows: z.number().int().min(0),
  errorRows: z.number().int().min(0)
})

const rowErrorSchema = z.object({
  sheetName: z.string(),
  rowNumber: z.number().int().positive(),
  field: z.string(),
  reason: z.string()
})

const previewBaseSchema = z.object({
  previewId: z.string().min(1),
  counts: uploadCountsSchema,
  rowErrors: rowErrorSchema.array()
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

const taxPreviewResponseSchema = previewBaseSchema.extend({
  rows: taxPreviewRowSchema.array()
})

const bankPreviewResponseSchema = previewBaseSchema.extend({
  rows: bankPreviewRowSchema.array()
})

const confirmResponseSchema = z.object({
  batchId: z.string().min(1),
  counts: confirmCountsSchema
})

const uploadBatchSchema = z.object({
  id: z.string().min(1),
  organizationId: z.string().min(1),
  sourceType: uploadSourceTypeSchema,
  fileName: z.string(),
  uploadedAt: z.string(),
  status: z.string(),
  totalRows: z.number().int().min(0),
  insertedRows: z.number().int().min(0),
  duplicateRows: z.number().int().min(0),
  errorRows: z.number().int().min(0)
})

const batchesResponseSchema = z.object({
  batches: uploadBatchSchema.array()
})

const errorResponseSchema = z.object({
  error: z.string()
})

export type UploadCounts = z.infer<typeof uploadCountsSchema>
export type RowError = z.infer<typeof rowErrorSchema>
export type ConfirmResponse = z.infer<typeof confirmResponseSchema>
export type UploadBatch = z.infer<typeof uploadBatchSchema>

export type TaxPreviewRow = z.infer<typeof taxPreviewRowSchema> & Readonly<{ sourceType: "tax_invoice" }>
export type BankPreviewRow = z.infer<typeof bankPreviewRowSchema> & Readonly<{ sourceType: "bank_transaction" }>
export type PreviewRow = TaxPreviewRow | BankPreviewRow

export type PreviewState = Readonly<{
  previewId: string
  sourceType: UploadSourceType
  counts: UploadCounts
  rows: readonly PreviewRow[]
  rowErrors: readonly RowError[]
}>

type JsonRequest = Readonly<{
  url: string
  method: "GET" | "POST"
  body?: BodyInit
  headers?: HeadersInit
}>

export async function previewWorkbook(input: Readonly<{
  organizationId: string
  sourceType: UploadSourceType
  file: File
}>): Promise<PreviewState> {
  const formData = new FormData()
  formData.set("organizationId", input.organizationId)
  formData.set("sourceType", input.sourceType)
  formData.set("file", input.file)
  const payload = await requestJson({ url: "/api/uploads/preview", method: "POST", body: formData })
  return parsePreviewResponse(input.sourceType, payload)
}

export async function confirmPreview(previewId: string): Promise<ConfirmResponse> {
  const payload = await requestJson({
    url: "/api/uploads/confirm",
    method: "POST",
    body: JSON.stringify({ previewId }),
    headers: { "content-type": "application/json" }
  })
  return confirmResponseSchema.parse(payload)
}

export async function listBatches(): Promise<readonly UploadBatch[]> {
  const payload = await requestJson({ url: "/api/uploads/batches", method: "GET" })
  return batchesResponseSchema.parse(payload).batches
}

function parsePreviewResponse(sourceType: UploadSourceType, payload: unknown): PreviewState {
  switch (sourceType) {
    case "tax_invoice": {
      const parsed = taxPreviewResponseSchema.parse(payload)
      return { ...parsed, sourceType, rows: parsed.rows.map((row) => ({ ...row, sourceType })) }
    }
    case "bank_transaction": {
      const parsed = bankPreviewResponseSchema.parse(payload)
      return { ...parsed, sourceType, rows: parsed.rows.map((row) => ({ ...row, sourceType })) }
    }
  }
}

async function requestJson(request: JsonRequest): Promise<unknown> {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), 15_000)
  try {
    const init: RequestInit = {
      method: request.method,
      signal: controller.signal
    }
    if (request.body !== undefined) {
      init.body = request.body
    }
    if (request.headers !== undefined) {
      init.headers = request.headers
    }
    const response = await fetch(request.url, init)
    const payload: unknown = await response.json()
    if (!response.ok) {
      throw new Error(errorMessage(payload))
    }
    return payload
  } finally {
    window.clearTimeout(timeoutId)
  }
}

function errorMessage(payload: unknown): string {
  const parsed = errorResponseSchema.safeParse(payload)
  return parsed.success ? parsed.data.error : "Upload request failed."
}
