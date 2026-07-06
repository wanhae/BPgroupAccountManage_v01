import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { POST as bulkUpdateTags } from "@/app/api/annotations/tags/bulk/route"
import { POST as updateTags } from "@/app/api/annotations/tags/route"
import { prisma } from "@/lib/db/prisma"
import { resetUploadApiState } from "./upload-test-helpers"
import { readJson, seedTransactionRows } from "./transaction-test-helpers"

type AnnotationTagResponse = {
  readonly annotation: {
    readonly sourceType: "tax_invoice" | "bank_transaction"
    readonly sourceId: string
    readonly tags: readonly string[]
  }
}

type BulkAnnotationTagResponse = {
  readonly annotations: readonly AnnotationTagResponse["annotation"][]
}

beforeEach(async () => {
  await resetUploadApiState()
})

afterEach(async () => {
  await resetUploadApiState()
})

describe("annotation tag APIs", () => {
  it("updates one row's tags with normalization, Korean text, and audit history", async () => {
    // Given: an imported bank transaction exists with no annotation.
    const { bankTransactionId } = await seedTransactionRows()

    // When: duplicate, blank, comma-containing, and Korean tags are posted for the row.
    const response = await updateTags(annotationRequest("http://test.local/api/annotations/tags", {
      sourceType: "bank_transaction",
      sourceId: bankTransactionId,
      tags: ["  검토  ", "", "urgent, 검토", "urgent"]
    }))
    const body = await readJson<AnnotationTagResponse>(response)

    // Then: tags are persisted as a trimmed first-seen JSON array and an audit row captures before/after.
    expect(response.status).toBe(200)
    expect(body.annotation).toEqual({
      sourceType: "bank_transaction",
      sourceId: bankTransactionId,
      tags: ["검토", "urgent"]
    })
    const annotation = await prisma.transactionAnnotation.findUniqueOrThrow({
      where: { sourceType_sourceId: { sourceType: "bank_transaction", sourceId: bankTransactionId } }
    })
    expect(annotation.tags).toBe("[\"검토\",\"urgent\"]")
    const auditLogs = await prisma.annotationAuditLog.findMany({
      where: { sourceType: "bank_transaction", sourceId: bankTransactionId },
      orderBy: { createdAt: "asc" }
    })
    expect(auditLogs).toHaveLength(1)
    expect(auditLogs[0]).toEqual(
      expect.objectContaining({
        actor: "local-editor",
        fieldName: "tags",
        beforeValue: null,
        afterValue: "[\"검토\",\"urgent\"]"
      })
    )
  })

  it("clears tags and records the previous value in audit history", async () => {
    // Given: an imported tax invoice already has tags.
    const { taxInvoiceId } = await seedTransactionRows()

    // When: the client posts an empty tag array.
    const response = await updateTags(annotationRequest("http://test.local/api/annotations/tags", {
      sourceType: "tax_invoice",
      sourceId: taxInvoiceId,
      tags: []
    }))
    const body = await readJson<AnnotationTagResponse>(response)

    // Then: the annotation remains, tags are cleared, and audit before/after values are exact JSON text.
    expect(response.status).toBe(200)
    expect(body.annotation.tags).toEqual([])
    const auditLogs = await prisma.annotationAuditLog.findMany({
      where: { sourceType: "tax_invoice", sourceId: taxInvoiceId },
      orderBy: { createdAt: "desc" }
    })
    expect(auditLogs[0]).toEqual(
      expect.objectContaining({
        beforeValue: "[\"review\",\"raw-safe\"]",
        afterValue: "[]"
      })
    )
  })

  it("bulk updates selected rows from one source without mutating raw transaction rows", async () => {
    // Given: imported tax and bank rows exist, and raw bank data is captured before annotation writes.
    const { bankTransactionId, taxInvoiceId } = await seedTransactionRows()
    const beforeBankRow = await prisma.bankTransaction.findUniqueOrThrow({
      where: { id: bankTransactionId }
    })
    const beforeTaxAnnotation = await prisma.transactionAnnotation.findUnique({
      where: { sourceType_sourceId: { sourceType: "tax_invoice", sourceId: taxInvoiceId } }
    })

    // When: bulk tags are applied to selected bank rows only.
    const response = await bulkUpdateTags(annotationRequest("http://test.local/api/annotations/tags/bulk", {
      sourceType: "bank_transaction",
      sourceIds: [bankTransactionId],
      tags: [" bulk ", "검토", "bulk"]
    }))
    const body = await readJson<BulkAnnotationTagResponse>(response)

    // Then: bank annotation and audit rows are written, the tax annotation is untouched, and raw bank fields do not change.
    expect(response.status).toBe(200)
    expect(body.annotations).toEqual([
      {
        sourceType: "bank_transaction",
        sourceId: bankTransactionId,
        tags: ["bulk", "검토"]
      }
    ])
    const afterBankRow = await prisma.bankTransaction.findUniqueOrThrow({
      where: { id: bankTransactionId }
    })
    expect(afterBankRow).toEqual(beforeBankRow)
    const afterTaxAnnotation = await prisma.transactionAnnotation.findUnique({
      where: { sourceType_sourceId: { sourceType: "tax_invoice", sourceId: taxInvoiceId } }
    })
    expect(afterTaxAnnotation).toEqual(beforeTaxAnnotation)
    expect(await prisma.annotationAuditLog.count({ where: { sourceType: "bank_transaction" } })).toBe(1)
  })

  it("rejects malformed tags at the API boundary", async () => {
    // Given: an imported bank row exists.
    const { bankTransactionId } = await seedTransactionRows()

    // When: a non-string tag crosses the request boundary.
    const response = await updateTags(annotationRequest("http://test.local/api/annotations/tags", {
      sourceType: "bank_transaction",
      sourceId: bankTransactionId,
      tags: ["ok", 123]
    }))
    const body = await readJson<{ readonly error: string }>(response)

    // Then: the boundary rejects the malformed payload before writing annotations or audits.
    expect(response.status).toBe(400)
    expect(body.error).toContain("Invalid")
    expect(await prisma.transactionAnnotation.count({ where: { sourceType: "bank_transaction" } })).toBe(0)
    expect(await prisma.annotationAuditLog.count()).toBe(0)
  })

  it("rejects single-row payloads with non-tag annotation fields before writing", async () => {
    // Given: an imported bank row exists with no annotation.
    const { bankTransactionId } = await seedTransactionRows()

    // When: a tag edit payload also includes a non-tag annotation field.
    const response = await updateTags(annotationRequest("http://test.local/api/annotations/tags", {
      sourceType: "bank_transaction",
      sourceId: bankTransactionId,
      tags: ["ok"],
      categoryL1: "SHOULD_NOT_BE_ACCEPTED"
    }))
    const body = await readJson<{ readonly error: string }>(response)

    // Then: the boundary rejects the payload before writing annotations or audits.
    expect(response.status).toBe(400)
    expect(body.error).toContain("Invalid")
    expect(await prisma.transactionAnnotation.count({ where: { sourceType: "bank_transaction" } })).toBe(0)
    expect(await prisma.annotationAuditLog.count({ where: { sourceType: "bank_transaction" } })).toBe(0)
  })

  it("rejects bulk payloads with non-tag annotation fields before writing", async () => {
    // Given: imported bank and tax rows exist.
    const { bankTransactionId } = await seedTransactionRows()

    // When: a bulk tag edit payload also includes a non-tag annotation field.
    const response = await bulkUpdateTags(annotationRequest("http://test.local/api/annotations/tags/bulk", {
      sourceType: "bank_transaction",
      sourceIds: [bankTransactionId],
      tags: ["bulk"],
      cashflowClass: "SHOULD_NOT_BE_ACCEPTED"
    }))
    const body = await readJson<{ readonly error: string }>(response)

    // Then: the boundary rejects the payload before writing annotations or audits.
    expect(response.status).toBe(400)
    expect(body.error).toContain("Invalid")
    expect(await prisma.transactionAnnotation.count({ where: { sourceType: "bank_transaction" } })).toBe(0)
    expect(await prisma.annotationAuditLog.count({ where: { sourceType: "bank_transaction" } })).toBe(0)
  })
})

function annotationRequest(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  })
}
