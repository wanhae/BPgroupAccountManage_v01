import type { Prisma } from "@/generated/prisma/client/client"
import { prisma } from "@/lib/db/prisma"

import { UploadApiError } from "./upload-errors"
import { acquirePreviewLock, markPreviewConsumed, readPreviewArtifact } from "./preview-store"
import type { BankPreviewRow, TaxPreviewRow, UploadPreviewArtifact } from "./upload-schemas"
import type { UploadSourceType } from "./upload-schemas"

type ConfirmUploadResult = {
  readonly batchId: string
  readonly counts: {
    readonly totalRows: number
    readonly insertedRows: number
    readonly duplicateRows: number
    readonly errorRows: number
  }
}

type TaxPreviewArtifact = Extract<UploadPreviewArtifact, { readonly sourceType: "tax_invoice" }>
type BankPreviewArtifact = Extract<UploadPreviewArtifact, { readonly sourceType: "bank_transaction" }>

export async function confirmUploadPreview(previewId: string): Promise<ConfirmUploadResult> {
  const lock = await acquirePreviewLock(previewId)
  try {
    const artifact = await readPreviewArtifact(previewId)
    if (artifact.rowErrors.length > 0) {
      throw new UploadApiError(400, "Cannot confirm a preview with validation errors.")
    }
    const result = await importPreviewArtifact(artifact)
    await markPreviewConsumed(artifact)
    return result
  } finally {
    await lock.release()
  }
}

async function importPreviewArtifact(artifact: UploadPreviewArtifact): Promise<ConfirmUploadResult> {
  switch (artifact.sourceType) {
    case "tax_invoice":
      return importTaxPreview(artifact)
    case "bank_transaction":
      return importBankPreview(artifact)
  }
}

async function importTaxPreview(artifact: TaxPreviewArtifact): Promise<ConfirmUploadResult> {
  return prisma.$transaction(async (tx) => {
    const duplicateHashes = await existingHashes({
      tx,
      organizationId: artifact.organizationId,
      sourceType: artifact.sourceType,
      rowHashes: artifact.rows.map((row) => row.rowHash)
    })
    const newRows = artifact.rows.filter((row) => row.status === "new" && !duplicateHashes.has(row.rowHash))
    const batch = await tx.uploadBatch.create({
      data: batchData(artifact, newRows.length, artifact.rows.length - newRows.length)
    })
    for (const row of newRows) {
      await tx.taxInvoice.create({
        data: taxInvoiceData(artifact.organizationId, batch.id, row)
      })
    }
    return confirmResult(batch.id, artifact.rows.length, newRows.length)
  })
}

async function importBankPreview(artifact: BankPreviewArtifact): Promise<ConfirmUploadResult> {
  return prisma.$transaction(async (tx) => {
    const duplicateHashes = await existingHashes({
      tx,
      organizationId: artifact.organizationId,
      sourceType: artifact.sourceType,
      rowHashes: artifact.rows.map((row) => row.rowHash)
    })
    const newRows = artifact.rows.filter((row) => row.status === "new" && !duplicateHashes.has(row.rowHash))
    const batch = await tx.uploadBatch.create({
      data: batchData(artifact, newRows.length, artifact.rows.length - newRows.length)
    })
    for (const row of newRows) {
      await tx.bankTransaction.create({
        data: bankTransactionData(artifact.organizationId, batch.id, row)
      })
    }
    return confirmResult(batch.id, artifact.rows.length, newRows.length)
  })
}

type ExistingHashesInput = {
  readonly tx: Prisma.TransactionClient
  readonly organizationId: string
  readonly sourceType: UploadSourceType
  readonly rowHashes: readonly string[]
}

async function existingHashes(input: ExistingHashesInput): Promise<ReadonlySet<string>> {
  if (input.rowHashes.length === 0) {
    return new Set<string>()
  }
  switch (input.sourceType) {
    case "tax_invoice": {
      const rows = await input.tx.taxInvoice.findMany({
        where: { organizationId: input.organizationId, rowHash: { in: [...input.rowHashes] } },
        select: { rowHash: true }
      })
      return new Set(rows.map((row) => row.rowHash))
    }
    case "bank_transaction": {
      const rows = await input.tx.bankTransaction.findMany({
        where: { organizationId: input.organizationId, rowHash: { in: [...input.rowHashes] } },
        select: { rowHash: true }
      })
      return new Set(rows.map((row) => row.rowHash))
    }
  }
}

function batchData(
  artifact: UploadPreviewArtifact,
  insertedRows: number,
  duplicateRows: number
): Prisma.UploadBatchUncheckedCreateInput {
  return {
    organizationId: artifact.organizationId,
    sourceType: artifact.sourceType,
    fileName: artifact.fileName,
    fileHash: artifact.fileHash,
    uploadedBy: "local-editor",
    uploadedAt: new Date(),
    status: "imported",
    totalRows: artifact.rows.length,
    insertedRows,
    duplicateRows,
    errorRows: 0
  }
}

function taxInvoiceData(
  organizationId: string,
  uploadBatchId: string,
  row: TaxPreviewRow
): Prisma.TaxInvoiceUncheckedCreateInput {
  return {
    uploadBatchId,
    organizationId,
    issueDate: new Date(row.issueDate),
    writeDate: new Date(row.writeDate),
    invoiceDirection: row.invoiceDirection,
    counterpartyNameRaw: row.counterpartyNameRaw,
    counterpartyBusinessNumber: row.counterpartyBusinessNumber,
    itemName: row.itemName,
    supplyAmount: row.supplyAmount,
    vatAmount: row.vatAmount,
    totalAmount: row.totalAmount,
    rowHash: row.rowHash
  }
}

function bankTransactionData(
  organizationId: string,
  uploadBatchId: string,
  row: BankPreviewRow
): Prisma.BankTransactionUncheckedCreateInput {
  return {
    uploadBatchId,
    organizationId,
    transactionAt: new Date(row.transactionAt),
    bankName: row.bankName,
    accountNumber: row.accountNumber,
    accountAlias: row.accountAlias,
    depositAmount: row.depositAmount,
    withdrawalAmount: row.withdrawalAmount,
    signedAmount: row.signedAmount,
    balanceAfter: row.balanceAfter,
    summary: row.summary,
    transactionType: row.transactionType,
    rowHash: row.rowHash
  }
}

function confirmResult(batchId: string, totalRows: number, insertedRows: number): ConfirmUploadResult {
  return {
    batchId,
    counts: {
      totalRows,
      insertedRows,
      duplicateRows: totalRows - insertedRows,
      errorRows: 0
    }
  }
}
