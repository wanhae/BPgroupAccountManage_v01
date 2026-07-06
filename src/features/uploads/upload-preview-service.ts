import { createHash } from "node:crypto"
import { Buffer } from "node:buffer"

import { parseBankTransactionsWorkbook } from "./parse-bank-transactions"
import { parseTaxInvoicesWorkbook } from "./parse-tax-invoices"
import { previewTtlMs, savePreviewArtifact } from "./preview-store"
import { UploadApiError } from "./upload-errors"
import type { BankPreviewRow, TaxPreviewRow, UploadCounts, UploadPreviewArtifact, UploadSourceType } from "./upload-schemas"
import { prisma } from "@/lib/db/prisma"

export type PreviewUploadInput = {
  readonly organizationId: string
  readonly sourceType: UploadSourceType
  readonly fileName: string
  readonly fileBuffer: Buffer
}

export async function createUploadPreview(input: PreviewUploadInput): Promise<UploadPreviewArtifact> {
  const organization = await prisma.organization.findUnique({ where: { id: input.organizationId } })
  if (organization === null) {
    throw new UploadApiError(400, "Organization was not found.")
  }
  switch (input.sourceType) {
    case "tax_invoice":
      return createTaxPreview(input)
    case "bank_transaction":
      return createBankPreview(input)
  }
}

async function createTaxPreview(input: PreviewUploadInput): Promise<UploadPreviewArtifact> {
  const result = await parseTaxInvoicesWorkbook(input.fileBuffer, { organizationId: input.organizationId })
  const duplicateHashes = await existingRowHashes(input.organizationId, input.sourceType, result.rows.map((row) => row.rowHash))
  const rows: TaxPreviewRow[] = rowsWithStatus(result.rows, duplicateHashes)
  const artifact: UploadPreviewArtifact = {
    ...artifactBase(input, countPreviewRows(rows, result.errors)),
    sourceType: "tax_invoice",
    rows,
    rowErrors: [...result.errors]
  }
  await savePreviewArtifact(artifact)
  return artifact
}

async function createBankPreview(input: PreviewUploadInput): Promise<UploadPreviewArtifact> {
  const result = await parseBankTransactionsWorkbook(input.fileBuffer, { organizationId: input.organizationId })
  const duplicateHashes = await existingRowHashes(input.organizationId, input.sourceType, result.rows.map((row) => row.rowHash))
  const rows: BankPreviewRow[] = rowsWithStatus(result.rows, duplicateHashes)
  const artifact: UploadPreviewArtifact = {
    ...artifactBase(input, countPreviewRows(rows, result.errors)),
    sourceType: "bank_transaction",
    rows,
    rowErrors: [...result.errors]
  }
  await savePreviewArtifact(artifact)
  return artifact
}

function rowStatus(duplicate: boolean): "new" | "duplicate" {
  return duplicate ? "duplicate" : "new"
}

function rowsWithStatus<Row extends { readonly rowHash: string }>(
  rows: readonly Row[],
  duplicateHashes: ReadonlySet<string>
): (Row & { readonly status: "new" | "duplicate" })[] {
  const seenHashes = new Set<string>()
  return rows.map((row) => {
    const duplicate = duplicateHashes.has(row.rowHash) || seenHashes.has(row.rowHash)
    seenHashes.add(row.rowHash)
    return { ...row, status: rowStatus(duplicate) }
  })
}

function artifactBase(input: PreviewUploadInput, counts: UploadCounts): Omit<UploadPreviewArtifact, "sourceType" | "rows" | "rowErrors"> {
  const createdAt = new Date()
  return {
    previewId: crypto.randomUUID(),
    organizationId: input.organizationId,
    fileName: input.fileName,
    fileHash: createHash("sha256").update(input.fileBuffer).digest("hex"),
    createdAt: createdAt.toISOString(),
    expiresAt: new Date(createdAt.getTime() + previewTtlMs()).toISOString(),
    counts
  }
}

async function existingRowHashes(
  organizationId: string,
  sourceType: UploadSourceType,
  rowHashes: readonly string[]
): Promise<ReadonlySet<string>> {
  if (rowHashes.length === 0) {
    return new Set<string>()
  }
  switch (sourceType) {
    case "tax_invoice": {
      const rows = await prisma.taxInvoice.findMany({
        where: { organizationId, rowHash: { in: [...rowHashes] } },
        select: { rowHash: true }
      })
      return new Set(rows.map((row) => row.rowHash))
    }
    case "bank_transaction": {
      const rows = await prisma.bankTransaction.findMany({
        where: { organizationId, rowHash: { in: [...rowHashes] } },
        select: { rowHash: true }
      })
      return new Set(rows.map((row) => row.rowHash))
    }
  }
}

function countPreviewRows(
  rows: readonly { readonly status: "new" | "duplicate" }[],
  rowErrors: readonly { readonly sheetName: string; readonly rowNumber: number }[]
): UploadCounts {
  const errorRowKeys = new Set(rowErrors.map((error) => `${error.sheetName}:${error.rowNumber}`))
  return {
    totalRows: rows.length + errorRowKeys.size,
    newRows: rows.filter((row) => row.status === "new").length,
    duplicateRows: rows.filter((row) => row.status === "duplicate").length,
    errorRows: errorRowKeys.size
  }
}
