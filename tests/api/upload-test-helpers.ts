import { rmSync } from "node:fs"

import { Buffer } from "node:buffer"

import ExcelJS from "exceljs"

import { POST as confirmUpload } from "@/app/api/uploads/confirm/route"
import { POST as previewUpload } from "@/app/api/uploads/preview/route"
import { prisma } from "@/lib/db/prisma"

const TAX_HEADERS = [
  "write_date",
  "issue_date",
  "invoice_direction",
  "counterparty_name",
  "business_number",
  "item_name",
  "supply_amount",
  "vat_amount",
  "total_amount"
] as const
const BANK_HEADERS = [
  "transaction_at",
  "bank_name",
  "account_number",
  "account_alias",
  "deposit_amount",
  "withdrawal_amount",
  "balance_after",
  "summary",
  "transaction_type"
] as const
export const PREVIEW_DIR = ".data/upload-previews"
const UPLOAD_API_ORGANIZATION_PREFIX = "Upload API "

type WorkbookSheet = {
  readonly name: string
  readonly rows: readonly (readonly unknown[])[]
}

export type PreviewResponse = {
  readonly previewId: string
  readonly counts: {
    readonly totalRows: number
    readonly newRows: number
    readonly duplicateRows: number
    readonly errorRows: number
  }
  readonly rows: readonly { readonly rowHash: string; readonly status: "new" | "duplicate" }[]
  readonly rowErrors: readonly { readonly rowNumber: number; readonly field: string; readonly reason: string }[]
}

export type ConfirmResponse = {
  readonly batchId: string
  readonly counts: {
    readonly totalRows: number
    readonly insertedRows: number
    readonly duplicateRows: number
    readonly errorRows: number
  }
}

export type BatchesResponse = {
  readonly batches: readonly {
    readonly id: string
    readonly sourceType: "tax_invoice" | "bank_transaction"
    readonly totalRows: number
    readonly insertedRows: number
    readonly duplicateRows: number
    readonly errorRows: number
  }[]
}

export async function taxWorkbook(rows: readonly (readonly unknown[])[]): Promise<Buffer> {
  return workbookBuffer([{ name: "Tax", rows: [TAX_HEADERS, ...rows] }])
}

export async function bankWorkbook(rows: readonly (readonly unknown[])[]): Promise<Buffer> {
  return workbookBuffer([{ name: "통합 거래내역", rows: [BANK_HEADERS, ...rows] }])
}

export async function createOrganization(): Promise<string> {
  const organization = await prisma.organization.create({
    data: {
      name: `${UPLOAD_API_ORGANIZATION_PREFIX}${crypto.randomUUID()}`,
      isConsolidationEntity: true
    }
  })
  return organization.id
}

export async function makePreviewRequest(input: {
  readonly organizationId: string
  readonly sourceType: "tax_invoice" | "bank_transaction"
  readonly fileName: string
  readonly workbook: Buffer
}): Promise<Response> {
  const formData = new FormData()
  formData.set("organizationId", input.organizationId)
  formData.set("sourceType", input.sourceType)
  formData.set("file", new File([new Uint8Array(input.workbook)], input.fileName))

  return previewUpload(
    new Request("http://test.local/api/uploads/preview", {
      method: "POST",
      body: formData
    })
  )
}

export async function confirmPreview(previewId: string): Promise<Response> {
  return confirmPreviewBody({ previewId })
}

export async function confirmPreviewBody(body: unknown): Promise<Response> {
  return confirmUpload(
    new Request("http://test.local/api/uploads/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    })
  )
}

export async function readJson<T>(response: Response): Promise<T> {
  return response.json()
}

export async function insertExistingTaxDuplicate(organizationId: string, rowHash: string): Promise<void> {
  const batch = await prisma.uploadBatch.create({
    data: {
      organizationId,
      sourceType: "tax_invoice",
      fileName: "existing.xlsx",
      fileHash: crypto.randomUUID(),
      uploadedBy: "test",
      status: "imported",
      totalRows: 1,
      insertedRows: 1,
      duplicateRows: 0,
      errorRows: 0
    }
  })
  await prisma.taxInvoice.create({
    data: {
      uploadBatchId: batch.id,
      organizationId,
      writeDate: new Date("2026-01-01T00:00:00.000Z"),
      issueDate: new Date("2026-01-02T00:00:00.000Z"),
      invoiceDirection: "sales",
      counterpartyNameRaw: "Alpha Co",
      counterpartyBusinessNumber: "1234567890",
      itemName: "Service A",
      supplyAmount: "1000",
      vatAmount: "100",
      totalAmount: "1100",
      rowHash
    }
  })
}

export async function resetUploadApiState(): Promise<void> {
  process.env["PREVIEW_TTL_MS"] = "1800000"
  rmSync(PREVIEW_DIR, { recursive: true, force: true })

  const organizations = await prisma.organization.findMany({
    where: { name: { startsWith: UPLOAD_API_ORGANIZATION_PREFIX } },
    select: { id: true }
  })
  const organizationIds = organizations.map((organization) => organization.id)
  if (organizationIds.length === 0) {
    return
  }

  const [taxInvoices, bankTransactions] = await Promise.all([
    prisma.taxInvoice.findMany({
      where: { organizationId: { in: organizationIds } },
      select: { id: true }
    }),
    prisma.bankTransaction.findMany({
      where: { organizationId: { in: organizationIds } },
      select: { id: true }
    })
  ])
  const taxInvoiceIds = taxInvoices.map((taxInvoice) => taxInvoice.id)
  const bankTransactionIds = bankTransactions.map((bankTransaction) => bankTransaction.id)

  if (taxInvoiceIds.length > 0) {
    await prisma.annotationAuditLog.deleteMany({
      where: { sourceType: "tax_invoice", sourceId: { in: taxInvoiceIds } }
    })
    await prisma.transactionAnnotation.deleteMany({
      where: { sourceType: "tax_invoice", sourceId: { in: taxInvoiceIds } }
    })
  }
  if (bankTransactionIds.length > 0) {
    await prisma.annotationAuditLog.deleteMany({
      where: { sourceType: "bank_transaction", sourceId: { in: bankTransactionIds } }
    })
    await prisma.transactionAnnotation.deleteMany({
      where: { sourceType: "bank_transaction", sourceId: { in: bankTransactionIds } }
    })
  }

  await prisma.bankTransaction.deleteMany({ where: { organizationId: { in: organizationIds } } })
  await prisma.taxInvoice.deleteMany({ where: { organizationId: { in: organizationIds } } })
  await prisma.uploadBatch.deleteMany({ where: { organizationId: { in: organizationIds } } })
  await prisma.organization.deleteMany({ where: { id: { in: organizationIds } } })
}

async function workbookBuffer(sheets: readonly WorkbookSheet[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.name)
    for (const row of sheet.rows) {
      worksheet.addRow([...row])
    }
  }

  const output = await workbook.xlsx.writeBuffer()
  return Buffer.from(output)
}
