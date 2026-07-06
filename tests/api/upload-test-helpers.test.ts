import { describe, expect, it } from "vitest"

import { prisma } from "@/lib/db/prisma"
import { resetUploadApiState } from "./upload-test-helpers"

describe("upload API test state cleanup", () => {
  it("preserves non-fixture upload data when resetting API test state", async () => {
    // Given: local data owned by a non-upload-api organization exists beside test fixtures.
    await resetUploadApiState()
    let organizationId: string | undefined
    let batchId: string | undefined
    let taxInvoiceId: string | undefined
    let annotationId: string | undefined

    try {
      const organization = await prisma.organization.create({
        data: {
          name: `DB Safety ${crypto.randomUUID()}`,
          isConsolidationEntity: true
        }
      })
      organizationId = organization.id
      const batch = await prisma.uploadBatch.create({
        data: {
          organizationId,
          sourceType: "tax_invoice",
          fileName: "sentinel.xlsx",
          fileHash: crypto.randomUUID(),
          uploadedBy: "local-user",
          status: "imported",
          totalRows: 1,
          insertedRows: 1,
          duplicateRows: 0,
          errorRows: 0
        }
      })
      batchId = batch.id
      const taxInvoice = await prisma.taxInvoice.create({
        data: {
          uploadBatchId: batchId,
          organizationId,
          writeDate: new Date("2026-01-01T00:00:00.000Z"),
          issueDate: new Date("2026-01-02T00:00:00.000Z"),
          invoiceDirection: "sales",
          counterpartyNameRaw: "Sentinel Co",
          counterpartyBusinessNumber: "1112223334",
          itemName: "Sentinel Service",
          supplyAmount: "1000",
          vatAmount: "100",
          totalAmount: "1100",
          rowHash: crypto.randomUUID()
        }
      })
      taxInvoiceId = taxInvoice.id
      const annotation = await prisma.transactionAnnotation.create({
        data: {
          sourceType: "tax_invoice",
          sourceId: taxInvoiceId,
          tags: "[\"sentinel\"]"
        }
      })
      annotationId = annotation.id
      await prisma.annotationAuditLog.create({
        data: {
          annotationId,
          sourceType: "tax_invoice",
          sourceId: taxInvoiceId,
          actor: "local-user",
          fieldName: "tags",
          beforeValue: null,
          afterValue: "[\"sentinel\"]"
        }
      })

      // When: the upload API test reset runs.
      await resetUploadApiState()

      // Then: non-fixture local data remains untouched.
      await expect(prisma.organization.count({ where: { id: organizationId } })).resolves.toBe(1)
      await expect(prisma.uploadBatch.count({ where: { id: batchId } })).resolves.toBe(1)
      await expect(prisma.taxInvoice.count({ where: { id: taxInvoiceId } })).resolves.toBe(1)
      await expect(prisma.transactionAnnotation.count({ where: { id: annotationId } })).resolves.toBe(1)
      await expect(prisma.annotationAuditLog.count({ where: { annotationId } })).resolves.toBe(1)
    } finally {
      if (annotationId !== undefined) {
        await prisma.annotationAuditLog.deleteMany({ where: { annotationId } })
        await prisma.transactionAnnotation.deleteMany({ where: { id: annotationId } })
      }
      if (taxInvoiceId !== undefined) {
        await prisma.taxInvoice.deleteMany({ where: { id: taxInvoiceId } })
      }
      if (batchId !== undefined) {
        await prisma.uploadBatch.deleteMany({ where: { id: batchId } })
      }
      if (organizationId !== undefined) {
        await prisma.organization.deleteMany({ where: { id: organizationId } })
      }
    }
  })
})
