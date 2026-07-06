import { existsSync } from "node:fs"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { GET as listUploadBatches } from "@/app/api/uploads/batches/route"
import { parseTaxInvoicesWorkbook } from "@/features/uploads/parse-tax-invoices"
import { prisma } from "@/lib/db/prisma"
import {
  bankWorkbook,
  confirmPreview,
  confirmPreviewBody,
  createOrganization,
  insertExistingTaxDuplicate,
  makePreviewRequest,
  PREVIEW_DIR,
  readJson,
  resetUploadApiState,
  taxWorkbook
} from "./upload-test-helpers"
import type { BatchesResponse, ConfirmResponse, PreviewResponse } from "./upload-test-helpers"

beforeEach(async () => {
  await resetUploadApiState()
})

afterEach(async () => {
  await resetUploadApiState()
})

describe("upload preview and confirm APIs", () => {
  it("returns preview counts, preview rows, and row errors when duplicates and invalid rows are present", async () => {
    // Given: one organization, one already-imported tax row, and a workbook with new, duplicate, and invalid rows.
    const organizationId = await createOrganization()
    const workbook = await taxWorkbook([
      ["2026-01-01", "2026-01-02", "sales", "Alpha Co", "1234567890", "Service A", 1000, 100, 1100],
      ["2026-01-03", "2026-01-04", "purchase", "Beta Co", "9998877777", "Materials", 2000, 200, 2200],
      ["not-a-date", "2026-01-05", "sales", "", "5555555555", "Broken", "bad", 10, 10]
    ])
    const duplicateRow = (await parseTaxInvoicesWorkbook(workbook, { organizationId })).rows[0]
    if (duplicateRow === undefined) {
      throw new Error("expected duplicate fixture row")
    }
    await insertExistingTaxDuplicate(organizationId, duplicateRow.rowHash)

    // When: the workbook is previewed through the API.
    const response = await makePreviewRequest({
      organizationId,
      sourceType: "tax_invoice",
      fileName: "preview.xlsx",
      workbook
    })
    const body = await readJson<PreviewResponse>(response)

    // Then: the API reports row counts and stores a server-side preview artifact.
    expect(response.status).toBe(200)
    expect(body.counts).toEqual({ totalRows: 3, newRows: 1, duplicateRows: 1, errorRows: 1 })
    expect(body.rows.map((row) => row.status)).toEqual(["duplicate", "new"])
    expect(body.rowErrors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rowNumber: 4, field: "write_date", reason: "Expected a valid date." }),
        expect.objectContaining({ rowNumber: 4, field: "counterparty_name", reason: "Required value is empty." }),
        expect.objectContaining({ rowNumber: 4, field: "supply_amount", reason: "Expected a valid money amount." })
      ])
    )
    expect(existsSync(`${PREVIEW_DIR}/${body.previewId}.json`)).toBe(true)
  })

  it("rejects legacy xls file names before workbook parsing", async () => {
    // Given: an organization and a valid workbook buffer using an unsupported legacy extension.
    const organizationId = await createOrganization()
    const workbook = await taxWorkbook([
      ["2026-01-01", "2026-01-02", "sales", "Alpha Co", "1234567890", "Service A", 1000, 100, 1100]
    ])

    // When: the workbook is previewed with a .xls file name.
    const response = await makePreviewRequest({
      organizationId,
      sourceType: "tax_invoice",
      fileName: "legacy.xls",
      workbook
    })
    const body = await readJson<{ readonly error: string }>(response)

    // Then: the upload boundary rejects the unsupported workbook format without storing a preview.
    expect(response.status).toBe(400)
    expect(body.error).toContain("Only .xlsx Excel workbooks are supported.")
    await expect(prisma.uploadBatch.count({ where: { organizationId } })).resolves.toBe(0)
  })

  it("imports valid new rows, records a batch, and lists batch history after confirm", async () => {
    // Given: a valid preview with two new rows.
    const organizationId = await createOrganization()
    const workbook = await taxWorkbook([
      ["2026-02-01", "2026-02-02", "sales", "Gamma Co", "1111122222", "Service G", 3000, 300, 3300],
      ["2026-02-03", "2026-02-04", "purchase", "Delta Co", "3333344444", "Parts D", 4000, 400, 4400]
    ])
    const previewResponse = await makePreviewRequest({
      organizationId,
      sourceType: "tax_invoice",
      fileName: "valid.xlsx",
      workbook
    })
    const previewBody = await readJson<PreviewResponse>(previewResponse)

    // When: the preview is confirmed and batch history is requested.
    const confirmResponse = await confirmPreview(previewBody.previewId)
    const confirmBody = await readJson<ConfirmResponse>(confirmResponse)
    const batchesResponse = await listUploadBatches()
    const batchesBody = await readJson<BatchesResponse>(batchesResponse)

    // Then: two rows are imported once and the upload batch persists its counts.
    expect(confirmResponse.status).toBe(200)
    expect(confirmBody.counts).toEqual({ totalRows: 2, insertedRows: 2, duplicateRows: 0, errorRows: 0 })
    await expect(prisma.taxInvoice.count({ where: { organizationId } })).resolves.toBe(2)
    expect(batchesResponse.status).toBe(200)
    expect(batchesBody.batches).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: confirmBody.batchId,
          sourceType: "tax_invoice",
          totalRows: 2,
          insertedRows: 2,
          duplicateRows: 0,
          errorRows: 0
        })
      ])
    )
  })

  it("rejects confirm payloads that include client-supplied rows and imports nothing", async () => {
    // Given: a valid server-side preview artifact and a confirm body containing client row data.
    const organizationId = await createOrganization()
    const workbook = await taxWorkbook([
      ["2026-02-11", "2026-02-12", "sales", "Strict Co", "5555566666", "Service S", 3100, 310, 3410]
    ])
    const previewBody = await readJson<PreviewResponse>(
      await makePreviewRequest({ organizationId, sourceType: "tax_invoice", fileName: "strict.xlsx", workbook })
    )

    // When: confirm is posted with both previewId and a forbidden rows field.
    const response = await confirmPreviewBody({
      previewId: previewBody.previewId,
      rows: [{ rowHash: "client-supplied" }]
    })
    const body = await readJson<{ readonly error: string }>(response)

    // Then: the boundary rejects the extra field before any import or batch write occurs.
    expect(response.status).toBe(400)
    expect(body.error).toContain("Unrecognized key")
    await expect(prisma.taxInvoice.count({ where: { organizationId } })).resolves.toBe(0)
    await expect(prisma.uploadBatch.count({ where: { organizationId } })).resolves.toBe(0)
  })

  it("prevents duplicate re-upload from creating duplicate raw records", async () => {
    // Given: a workbook that has already been imported once.
    const organizationId = await createOrganization()
    const workbook = await taxWorkbook([
      ["2026-03-01", "2026-03-02", "sales", "Echo Co", "1010101010", "Service E", 5000, 500, 5500]
    ])
    const firstPreview = await readJson<PreviewResponse>(
      await makePreviewRequest({ organizationId, sourceType: "tax_invoice", fileName: "first.xlsx", workbook })
    )
    await confirmPreview(firstPreview.previewId)

    // When: the same workbook is uploaded and confirmed again.
    const secondPreview = await readJson<PreviewResponse>(
      await makePreviewRequest({ organizationId, sourceType: "tax_invoice", fileName: "second.xlsx", workbook })
    )
    const secondConfirm = await confirmPreview(secondPreview.previewId)
    const secondConfirmBody = await readJson<ConfirmResponse>(secondConfirm)

    // Then: the duplicate is counted but no raw duplicate is inserted.
    expect(secondPreview.counts).toEqual({ totalRows: 1, newRows: 0, duplicateRows: 1, errorRows: 0 })
    expect(secondConfirm.status).toBe(200)
    expect(secondConfirmBody.counts).toEqual({ totalRows: 1, insertedRows: 0, duplicateRows: 1, errorRows: 0 })
    await expect(prisma.taxInvoice.count({ where: { organizationId } })).resolves.toBe(1)
  })

  it("counts duplicate rows inside one preview and imports only the first occurrence", async () => {
    // Given: a workbook containing the same normalized tax invoice row twice.
    const organizationId = await createOrganization()
    const workbook = await taxWorkbook([
      ["2026-03-21", "2026-03-22", "sales", "Echo Co", "1010101010", "Service E", 5000, 500, 5500],
      ["2026-03-21", "2026-03-22", "sales", "Echo Co", "1010101010", "Service E", 5000, 500, 5500]
    ])

    // When: the workbook is previewed and confirmed.
    const preview = await readJson<PreviewResponse>(
      await makePreviewRequest({ organizationId, sourceType: "tax_invoice", fileName: "internal-duplicates.xlsx", workbook })
    )
    const confirm = await confirmPreview(preview.previewId)
    const confirmBody = await readJson<ConfirmResponse>(confirm)

    // Then: only the first occurrence is inserted and the second is counted as duplicate.
    expect(preview.counts).toEqual({ totalRows: 2, newRows: 1, duplicateRows: 1, errorRows: 0 })
    expect(preview.rows.map((row) => row.status)).toEqual(["new", "duplicate"])
    expect(confirm.status).toBe(200)
    expect(confirmBody.counts).toEqual({ totalRows: 2, insertedRows: 1, duplicateRows: 1, errorRows: 0 })
    await expect(prisma.taxInvoice.count({ where: { organizationId } })).resolves.toBe(1)
  })

  it("previews, confirms, and duplicate-protects bank transaction uploads", async () => {
    // Given: a bank transaction workbook with one deposit and one withdrawal row.
    const organizationId = await createOrganization()
    const workbook = await bankWorkbook([
      ["2026-03-11 09:15:00", "Bank A", "111-222", "Main", "5,000", "", "15,000", "Customer deposit", "deposit"],
      ["2026-03-12 10:20:00", "Bank A", "111-222", "Main", "", "2,000", "13,000", "Vendor payout", "withdrawal"]
    ])
    const firstPreview = await readJson<PreviewResponse>(
      await makePreviewRequest({ organizationId, sourceType: "bank_transaction", fileName: "bank-first.xlsx", workbook })
    )

    // When: the bank workbook is confirmed once and then re-uploaded unchanged.
    const firstConfirm = await confirmPreview(firstPreview.previewId)
    const firstConfirmBody = await readJson<ConfirmResponse>(firstConfirm)
    const secondPreview = await readJson<PreviewResponse>(
      await makePreviewRequest({ organizationId, sourceType: "bank_transaction", fileName: "bank-second.xlsx", workbook })
    )
    const secondConfirm = await confirmPreview(secondPreview.previewId)
    const secondConfirmBody = await readJson<ConfirmResponse>(secondConfirm)
    const batchesResponse = await listUploadBatches()
    const batchesBody = await readJson<BatchesResponse>(batchesResponse)

    // Then: the first import inserts bank rows, the duplicate re-upload inserts none, and both batches record counts.
    expect(firstPreview.counts).toEqual({ totalRows: 2, newRows: 2, duplicateRows: 0, errorRows: 0 })
    expect(firstConfirm.status).toBe(200)
    expect(firstConfirmBody.counts).toEqual({ totalRows: 2, insertedRows: 2, duplicateRows: 0, errorRows: 0 })
    expect(secondPreview.counts).toEqual({ totalRows: 2, newRows: 0, duplicateRows: 2, errorRows: 0 })
    expect(secondConfirm.status).toBe(200)
    expect(secondConfirmBody.counts).toEqual({ totalRows: 2, insertedRows: 0, duplicateRows: 2, errorRows: 0 })
    await expect(prisma.bankTransaction.count({ where: { organizationId } })).resolves.toBe(2)
    await expect(prisma.uploadBatch.count({ where: { organizationId, sourceType: "bank_transaction" } })).resolves.toBe(2)
    expect(batchesResponse.status).toBe(200)
    expect(batchesBody.batches).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: firstConfirmBody.batchId,
          sourceType: "bank_transaction",
          totalRows: 2,
          insertedRows: 2,
          duplicateRows: 0,
          errorRows: 0
        }),
        expect.objectContaining({
          id: secondConfirmBody.batchId,
          sourceType: "bank_transaction",
          totalRows: 2,
          insertedRows: 0,
          duplicateRows: 2,
          errorRows: 0
        })
      ])
    )
  })

  it("rejects confirm when preview rows have validation errors", async () => {
    // Given: a preview artifact containing an invalid row.
    const organizationId = await createOrganization()
    const workbook = await taxWorkbook([
      ["bad-date", "2026-04-02", "sales", "", "1010101010", "Broken", 5000, 500, 5500]
    ])
    const previewBody = await readJson<PreviewResponse>(
      await makePreviewRequest({ organizationId, sourceType: "tax_invoice", fileName: "invalid.xlsx", workbook })
    )

    // When: the invalid preview is confirmed.
    const response = await confirmPreview(previewBody.previewId)
    const body = await readJson<{ readonly error: string }>(response)

    // Then: confirm is rejected and no batch or raw row is created.
    expect(response.status).toBe(400)
    expect(body.error).toContain("validation errors")
    await expect(prisma.taxInvoice.count({ where: { organizationId } })).resolves.toBe(0)
    await expect(prisma.uploadBatch.count({ where: { organizationId } })).resolves.toBe(0)
  })

  it("rejects missing and expired preview ids", async () => {
    // Given: a valid preview and an immediate TTL override.
    const organizationId = await createOrganization()
    process.env["PREVIEW_TTL_MS"] = "0"
    const workbook = await taxWorkbook([
      ["2026-05-01", "2026-05-02", "sales", "Foxtrot Co", "2020202020", "Service F", 6000, 600, 6600]
    ])
    const previewBody = await readJson<PreviewResponse>(
      await makePreviewRequest({ organizationId, sourceType: "tax_invoice", fileName: "ttl.xlsx", workbook })
    )

    // When: a missing id and an expired preview id are confirmed.
    const missingResponse = await confirmPreview(crypto.randomUUID())
    const expiredResponse = await confirmPreview(previewBody.previewId)

    // Then: both requests are rejected without importing rows.
    expect(missingResponse.status).toBe(404)
    expect(expiredResponse.status).toBe(410)
    await expect(prisma.taxInvoice.count({ where: { organizationId } })).resolves.toBe(0)
  })

  it("returns conflict for concurrent double confirm and creates no duplicate rows", async () => {
    // Given: a valid preview with one new row.
    const organizationId = await createOrganization()
    const workbook = await taxWorkbook([
      ["2026-06-01", "2026-06-02", "sales", "Hotel Co", "3030303030", "Service H", 7000, 700, 7700]
    ])
    const previewBody = await readJson<PreviewResponse>(
      await makePreviewRequest({ organizationId, sourceType: "tax_invoice", fileName: "double.xlsx", workbook })
    )

    // When: confirm is sent twice for the same preview id.
    const responses = await Promise.all([confirmPreview(previewBody.previewId), confirmPreview(previewBody.previewId)])
    const statuses = responses.map((response) => response.status).sort()

    // Then: one import succeeds, one call conflicts, and only one raw row exists.
    expect(statuses).toEqual([200, 409])
    await expect(prisma.taxInvoice.count({ where: { organizationId } })).resolves.toBe(1)
    await expect(prisma.uploadBatch.count({ where: { organizationId } })).resolves.toBe(1)
  })
})
