import { execFileSync } from "node:child_process"
import { randomUUID } from "node:crypto"
import { existsSync, rmSync } from "node:fs"
import { resolve } from "node:path"

import { expect, test } from "@playwright/test"

const evidenceDir = resolve(".omo/evidence")
const sampleTaxWorkbook = resolve(evidenceDir, "sample-tax.xlsx")
const sampleBankWorkbook = resolve(evidenceDir, "sample-bank.xlsx")
const badBankWorkbook = resolve(evidenceDir, "bad-bank-missing-sheet.xlsx")
const previewDir = resolve(".data/upload-previews")
const uploadCenterFixtureOrganizations = [
  { id: "org-upload-center-e2e-biopia", name: "Upload Center E2E Biopia" },
  { id: "org-upload-center-e2e-biologis", name: "Upload Center E2E Biologis" }
] as const
const uploadCenterFixtureOrganizationIds = uploadCenterFixtureOrganizations.map((organization) => organization.id)
const uploadCenterFixtureOrganizationIdSql = sqlList(uploadCenterFixtureOrganizationIds)

test.beforeAll(() => {
  if (!existsSync(sampleTaxWorkbook) || !existsSync(sampleBankWorkbook) || !existsSync(badBankWorkbook)) {
    execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", [
      "tsx",
      "scripts/qa/make-sample-workbooks.ts",
      evidenceDir
    ])
  }
  upsertUploadCenterFixtureOrganizations()
})

test.afterAll(() => {
  cleanupUploadCenterFixtureUploads()
  execSqliteScript([`DELETE FROM organizations WHERE id IN (${uploadCenterFixtureOrganizationIdSql})`])
})

test.beforeEach(async () => {
  rmSync(previewDir, { recursive: true, force: true })
  cleanupUploadCenterFixtureUploads()
})

function execSqliteScript(statements: readonly string[]): void {
  const sql = `PRAGMA foreign_keys = ON; ${statements.join("; ")};`
  execFileSync(process.execPath, [
    "-e",
    [
      "const Database = require('better-sqlite3')",
      "const db = new Database('prisma/dev.db')",
      `db.exec(${JSON.stringify(sql)})`,
      "db.close()"
    ].join(";")
  ])
}

function execSqliteNumber(sql: string): number {
  const output = execFileSync(process.execPath, [
    "-e",
    [
      "const Database = require('better-sqlite3')",
      "const db = new Database('prisma/dev.db')",
      `const row = db.prepare(${JSON.stringify(sql)}).get()`,
      "db.close()",
      "process.stdout.write(String(row.value))"
    ].join(";")
  ])
    .toString("utf8")
    .trim()
  const value = Number.parseInt(output, 10)
  if (Number.isNaN(value)) {
    throw new Error(`SQLite scalar did not return a number: ${output}`)
  }
  return value
}

function upsertUploadCenterFixtureOrganizations(): void {
  execSqliteScript(
    uploadCenterFixtureOrganizations.map(
      (organization) =>
        `INSERT INTO organizations (id, name, is_consolidation_entity, is_active, created_at, updated_at) VALUES (${sqlValue(organization.id)}, ${sqlValue(organization.name)}, 1, 1, datetime('now'), datetime('now')) ON CONFLICT(id) DO UPDATE SET name = excluded.name, is_consolidation_entity = 1, is_active = 1, updated_at = datetime('now')`
    )
  )
}

function cleanupUploadCenterFixtureUploads(): void {
  execSqliteScript([
    `DELETE FROM annotation_audit_logs WHERE (source_type = 'tax_invoice' AND source_id IN (SELECT id FROM tax_invoices WHERE organization_id IN (${uploadCenterFixtureOrganizationIdSql}))) OR (source_type = 'bank_transaction' AND source_id IN (SELECT id FROM bank_transactions WHERE organization_id IN (${uploadCenterFixtureOrganizationIdSql})))`,
    `DELETE FROM transaction_annotations WHERE (source_type = 'tax_invoice' AND source_id IN (SELECT id FROM tax_invoices WHERE organization_id IN (${uploadCenterFixtureOrganizationIdSql}))) OR (source_type = 'bank_transaction' AND source_id IN (SELECT id FROM bank_transactions WHERE organization_id IN (${uploadCenterFixtureOrganizationIdSql})))`,
    `DELETE FROM bank_transactions WHERE organization_id IN (${uploadCenterFixtureOrganizationIdSql})`,
    `DELETE FROM tax_invoices WHERE organization_id IN (${uploadCenterFixtureOrganizationIdSql})`,
    `DELETE FROM upload_batches WHERE organization_id IN (${uploadCenterFixtureOrganizationIdSql})`
  ])
}

function sqlList(values: readonly string[]): string {
  return values.map(sqlValue).join(", ")
}

function sqlValue(value: string): string {
  return `'${value.replaceAll("'", "''")}'`
}

test("preserves non-fixture upload data during upload-center cleanup", async () => {
  // Given: non-fixture local upload data exists beside stale upload-center fixture rows.
  const sentinelOrgId = `org-upload-center-sentinel-${randomUUID()}`
  const sentinelTaxBatchId = `batch-upload-center-sentinel-tax-${randomUUID()}`
  const sentinelBankBatchId = `batch-upload-center-sentinel-bank-${randomUUID()}`
  const sentinelTaxInvoiceId = `tax-upload-center-sentinel-${randomUUID()}`
  const sentinelBankTransactionId = `bank-upload-center-sentinel-${randomUUID()}`
  const sentinelAnnotationId = `annotation-upload-center-sentinel-${randomUUID()}`
  const sentinelAuditId = `audit-upload-center-sentinel-${randomUUID()}`
  const fixtureBatchId = `batch-upload-center-fixture-${randomUUID()}`
  const fixtureTaxInvoiceId = `tax-upload-center-fixture-${randomUUID()}`
  const fixtureAnnotationId = `annotation-upload-center-fixture-${randomUUID()}`

  try {
    execSqliteScript([
      `INSERT INTO organizations (id, name, is_consolidation_entity, is_active, created_at, updated_at) VALUES (${sqlValue(sentinelOrgId)}, ${sqlValue(`Upload Center Sentinel ${randomUUID()}`)}, 1, 1, datetime('now'), datetime('now'))`,
      `INSERT INTO upload_batches (id, organization_id, source_type, file_name, file_hash, uploaded_by, uploaded_at, status, total_rows, inserted_rows, duplicate_rows, error_rows) VALUES (${sqlValue(sentinelTaxBatchId)}, ${sqlValue(sentinelOrgId)}, 'tax_invoice', 'sentinel-tax.xlsx', ${sqlValue(randomUUID())}, 'sentinel', datetime('now'), 'imported', 1, 1, 0, 0)`,
      `INSERT INTO upload_batches (id, organization_id, source_type, file_name, file_hash, uploaded_by, uploaded_at, status, total_rows, inserted_rows, duplicate_rows, error_rows) VALUES (${sqlValue(sentinelBankBatchId)}, ${sqlValue(sentinelOrgId)}, 'bank_transaction', 'sentinel-bank.xlsx', ${sqlValue(randomUUID())}, 'sentinel', datetime('now'), 'imported', 1, 1, 0, 0)`,
      `INSERT INTO tax_invoices (id, upload_batch_id, organization_id, issue_date, write_date, invoice_direction, counterparty_name_raw, counterparty_business_number, item_name, supply_amount, vat_amount, total_amount, row_hash, created_at) VALUES (${sqlValue(sentinelTaxInvoiceId)}, ${sqlValue(sentinelTaxBatchId)}, ${sqlValue(sentinelOrgId)}, '2026-01-02T00:00:00.000Z', '2026-01-01T00:00:00.000Z', 'sales', 'Sentinel Co', '1112223334', 'Sentinel Service', '1000', '100', '1100', ${sqlValue(randomUUID())}, datetime('now'))`,
      `INSERT INTO bank_transactions (id, upload_batch_id, organization_id, transaction_at, bank_name, account_number, account_alias, deposit_amount, withdrawal_amount, signed_amount, balance_after, summary, transaction_type, row_hash, created_at) VALUES (${sqlValue(sentinelBankTransactionId)}, ${sqlValue(sentinelBankBatchId)}, ${sqlValue(sentinelOrgId)}, '2026-01-03T00:00:00.000Z', 'Sentinel Bank', '123-456', 'Main', '500', '0', '500', '1500', 'Sentinel deposit', 'deposit', ${sqlValue(randomUUID())}, datetime('now'))`,
      `INSERT INTO transaction_annotations (id, source_type, source_id, tags, created_at, updated_at) VALUES (${sqlValue(sentinelAnnotationId)}, 'tax_invoice', ${sqlValue(sentinelTaxInvoiceId)}, '["sentinel"]', datetime('now'), datetime('now'))`,
      `INSERT INTO annotation_audit_logs (id, annotation_id, source_type, source_id, actor, field_name, before_value, after_value, created_at) VALUES (${sqlValue(sentinelAuditId)}, ${sqlValue(sentinelAnnotationId)}, 'tax_invoice', ${sqlValue(sentinelTaxInvoiceId)}, 'sentinel', 'tags', NULL, '["sentinel"]', datetime('now'))`,
      `INSERT INTO upload_batches (id, organization_id, source_type, file_name, file_hash, uploaded_by, uploaded_at, status, total_rows, inserted_rows, duplicate_rows, error_rows) VALUES (${sqlValue(fixtureBatchId)}, ${sqlValue(uploadCenterFixtureOrganizations[0].id)}, 'tax_invoice', 'fixture-tax.xlsx', ${sqlValue(randomUUID())}, 'fixture', datetime('now'), 'imported', 1, 1, 0, 0)`,
      `INSERT INTO tax_invoices (id, upload_batch_id, organization_id, issue_date, write_date, invoice_direction, counterparty_name_raw, counterparty_business_number, item_name, supply_amount, vat_amount, total_amount, row_hash, created_at) VALUES (${sqlValue(fixtureTaxInvoiceId)}, ${sqlValue(fixtureBatchId)}, ${sqlValue(uploadCenterFixtureOrganizations[0].id)}, '2026-01-02T00:00:00.000Z', '2026-01-01T00:00:00.000Z', 'sales', 'Fixture Co', '9998887776', 'Fixture Service', '1000', '100', '1100', ${sqlValue(randomUUID())}, datetime('now'))`,
      `INSERT INTO transaction_annotations (id, source_type, source_id, tags, created_at, updated_at) VALUES (${sqlValue(fixtureAnnotationId)}, 'tax_invoice', ${sqlValue(fixtureTaxInvoiceId)}, '["fixture"]', datetime('now'), datetime('now'))`
    ])

    // When: upload-center fixture cleanup runs.
    cleanupUploadCenterFixtureUploads()

    // Then: non-fixture data remains while fixture-owned rows are removed.
    expect(execSqliteNumber(`SELECT COUNT(*) AS value FROM upload_batches WHERE id = ${sqlValue(sentinelTaxBatchId)}`)).toBe(1)
    expect(execSqliteNumber(`SELECT COUNT(*) AS value FROM upload_batches WHERE id = ${sqlValue(sentinelBankBatchId)}`)).toBe(1)
    expect(execSqliteNumber(`SELECT COUNT(*) AS value FROM tax_invoices WHERE id = ${sqlValue(sentinelTaxInvoiceId)}`)).toBe(1)
    expect(execSqliteNumber(`SELECT COUNT(*) AS value FROM bank_transactions WHERE id = ${sqlValue(sentinelBankTransactionId)}`)).toBe(1)
    expect(execSqliteNumber(`SELECT COUNT(*) AS value FROM transaction_annotations WHERE id = ${sqlValue(sentinelAnnotationId)}`)).toBe(1)
    expect(execSqliteNumber(`SELECT COUNT(*) AS value FROM annotation_audit_logs WHERE id = ${sqlValue(sentinelAuditId)}`)).toBe(1)
    expect(execSqliteNumber(`SELECT COUNT(*) AS value FROM upload_batches WHERE id = ${sqlValue(fixtureBatchId)}`)).toBe(0)
    expect(execSqliteNumber(`SELECT COUNT(*) AS value FROM tax_invoices WHERE id = ${sqlValue(fixtureTaxInvoiceId)}`)).toBe(0)
    expect(execSqliteNumber(`SELECT COUNT(*) AS value FROM transaction_annotations WHERE id = ${sqlValue(fixtureAnnotationId)}`)).toBe(0)
  } finally {
    execSqliteScript([
      `DELETE FROM annotation_audit_logs WHERE id = ${sqlValue(sentinelAuditId)}`,
      `DELETE FROM transaction_annotations WHERE id = ${sqlValue(sentinelAnnotationId)}`,
      `DELETE FROM bank_transactions WHERE id = ${sqlValue(sentinelBankTransactionId)}`,
      `DELETE FROM tax_invoices WHERE id = ${sqlValue(sentinelTaxInvoiceId)}`,
      `DELETE FROM upload_batches WHERE id IN (${sqlList([sentinelTaxBatchId, sentinelBankBatchId])})`,
      `DELETE FROM organizations WHERE id = ${sqlValue(sentinelOrgId)}`
    ])
  }
})

test("previews and imports tax and bank workbooks through Upload Center", async ({ page }) => {
  // Given: the Upload Center is open for a local editor with clean upload history.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/uploads")

  const organization = page.getByLabel("Organization")
  const sourceType = page.getByLabel("Source type")
  const fileInput = page.getByLabel("Excel workbook")
  const previewButton = page.getByRole("button", { name: "Preview workbook" })
  const confirmButton = page.getByRole("button", { name: "Confirm import" })

  await expect(page.getByRole("heading", { name: "Upload Center" })).toBeVisible()
  await expect(confirmButton).toBeDisabled()
  await organization.selectOption(uploadCenterFixtureOrganizations[0].id)

  // When: a tax workbook is selected and previewed.
  await sourceType.selectOption("tax_invoice")
  await fileInput.setInputFiles(sampleTaxWorkbook)
  await previewButton.click()

  // Then: the preview shows valid new rows and enables import.
  await expect(page.getByTestId("new-row-count")).toContainText("2")
  await expect(page.getByTestId("duplicate-row-count")).toContainText("0")
  await expect(page.getByTestId("error-row-count")).toContainText("0")
  await expect(page.getByRole("cell", { name: "Alpha Co" })).toBeVisible()
  await expect(confirmButton).toBeEnabled()
  await page.setViewportSize({ width: 375, height: 900 })
  await page.screenshot({ fullPage: true, path: ".omo/evidence/task-5-upload-375.png" })

  // When: the tax preview is confirmed.
  await confirmButton.click()

  // Then: import counts and batch history refresh from the live API.
  await expect(page.getByText("Imported 2 of 2 rows.")).toBeVisible()
  await expect(page.getByTestId("batch-history")).toContainText("sample-tax.xlsx")
  await page.setViewportSize({ width: 768, height: 900 })
  await page.screenshot({ fullPage: true, path: ".omo/evidence/task-5-upload-768.png" })

  // When: the same tax workbook is previewed again.
  await fileInput.setInputFiles(sampleTaxWorkbook)
  await previewButton.click()

  // Then: it is reported as duplicate-only and confirm is disabled.
  await expect(page.getByTestId("new-row-count")).toContainText("0")
  await expect(page.getByTestId("duplicate-row-count")).toContainText("2")
  await expect(confirmButton).toBeDisabled()

  // When: a bank workbook is previewed and imported.
  await sourceType.selectOption("bank_transaction")
  await fileInput.setInputFiles(sampleBankWorkbook)
  await previewButton.click()
  await expect(page.getByTestId("new-row-count")).toContainText("2")
  await expect(page.getByRole("cell", { name: "Customer deposit" })).toBeVisible()
  await expect(confirmButton).toBeEnabled()
  await confirmButton.click()

  // Then: bank import history is visible with inserted counts.
  await expect(page.getByText("Imported 2 of 2 rows.")).toBeVisible()
  await expect(page.getByTestId("batch-history")).toContainText("sample-bank.xlsx")
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.screenshot({ fullPage: true, path: ".omo/evidence/task-5-upload-1280.png" })
})

test("shows workbook errors and keeps confirm disabled for a bad bank workbook", async ({ page }) => {
  // Given: the Upload Center is open with bank uploads selected.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/uploads")
  await page.getByLabel("Organization").selectOption(uploadCenterFixtureOrganizations[0].id)
  await page.getByLabel("Source type").selectOption("bank_transaction")

  // When: a bank workbook missing the integrated transaction sheet is previewed.
  await page.getByLabel("Excel workbook").setInputFiles(badBankWorkbook)
  await page.getByRole("button", { name: "Preview workbook" }).click()

  // Then: the API error is shown and import remains unavailable.
  await expect(page.getByRole("region", { name: "Upload Center" }).getByRole("alert")).toContainText("sheet")
  await expect(page.getByRole("button", { name: "Confirm import" })).toBeDisabled()
  await page.screenshot({ fullPage: true, path: ".omo/evidence/task-5-upload-error.png" })
})
