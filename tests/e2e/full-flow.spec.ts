import { execFileSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

import { expect, test, type Page } from "@playwright/test"

const evidenceDir = resolve(".omo/evidence")
const sampleTaxWorkbook = resolve(evidenceDir, "sample-tax.xlsx")
const sampleBankWorkbook = resolve(evidenceDir, "sample-bank.xlsx")
const fullFlowOrganizationId = "org-task-8-full-flow"

test.beforeAll(() => {
  mkdirSync(evidenceDir, { recursive: true })
  runCommand(["tsx", "scripts/qa/make-sample-workbooks.ts", evidenceDir])
})

test.afterEach(() => {
  runCommand(["tsx", "scripts/qa/full-flow.ts", "cleanup"])
})

test("drives upload import table and tag annotations through the production UI", async ({ page }) => {
  // Given: Task 8 fixtures and preview artifacts start from a clean local database state.
  runCommand(["tsx", "scripts/qa/full-flow.ts", "prepare"])

  // When: tax invoices are uploaded, previewed, imported, and previewed again as duplicates.
  await page.setViewportSize({ width: 375, height: 900 })
  await page.goto("/uploads")
  await page.getByLabel("Organization").selectOption(fullFlowOrganizationId)
  await page.getByLabel("Source type").selectOption("tax_invoice")
  await page.getByLabel("Excel workbook").setInputFiles(sampleTaxWorkbook)
  await page.getByRole("button", { name: "Preview workbook" }).click()

  // Then: the upload surface is readable at 375px and tax rows are importable.
  await expect(page.getByTestId("new-row-count")).toContainText("2")
  await expect(page.getByTestId("duplicate-row-count")).toContainText("0")
  await expect(page.getByTestId("error-row-count")).toContainText("0")
  await expect(page.getByRole("cell", { name: "Alpha Co" })).toBeVisible()
  await assertNoTextOverflow(page)
  await scrollToPageTop(page)
  await page.screenshot({ fullPage: false, path: ".omo/evidence/task-8-upload-375.png" })
  await page.getByRole("button", { name: "Confirm import" }).click()
  await expect(page.getByText("Imported 2 of 2 rows.")).toBeVisible()
  await page.getByLabel("Excel workbook").setInputFiles(sampleTaxWorkbook)
  await page.getByRole("button", { name: "Preview workbook" }).click()
  await expect(page.getByTestId("new-row-count")).toContainText("0")
  await expect(page.getByTestId("duplicate-row-count")).toContainText("2")
  await expect(page.getByRole("button", { name: "Confirm import" })).toBeDisabled()

  // When: bank transactions are uploaded and imported from the same browser journey.
  await page.getByLabel("Source type").selectOption("bank_transaction")
  await page.getByLabel("Excel workbook").setInputFiles(sampleBankWorkbook)
  await page.getByRole("button", { name: "Preview workbook" }).click()
  await expect(page.getByRole("cell", { name: "Customer deposit" })).toBeVisible()
  await page.getByRole("button", { name: "Confirm import" }).click()
  await expect(page.getByText("Imported 2 of 2 rows.")).toBeVisible()

  // Then: imported tax rows render as read-only text at tablet width.
  await page.setViewportSize({ width: 768, height: 900 })
  await page.goto(`/transactions?source=tax_invoice&organizationId=${fullFlowOrganizationId}&search=Co`)
  await expect(page.getByLabel("Organization")).toHaveValue(fullFlowOrganizationId)
  await expect(page.getByRole("cell", { exact: true, name: "Alpha Co" })).toBeVisible()
  await expect(page.getByRole("cell", { exact: true, name: "Beta Co" })).toBeVisible()
  await expect(page.locator(".transaction-table tbody tr")).toHaveCount(2)
  await expect(page.locator("[data-raw-cell='true']").locator("input, textarea, select, [contenteditable='true']")).toHaveCount(0)
  await assertNoTextOverflow(page)
  await scrollToPageTop(page)
  await page.screenshot({ fullPage: true, path: ".omo/evidence/task-8-table-768.png" })

  // When: one bank row gets tags, then both visible bank rows receive a bulk tag.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`/transactions?source=bank_transaction&organizationId=${fullFlowOrganizationId}&search=Bank%20A`)
  await expect(page.getByLabel("Organization")).toHaveValue(fullFlowOrganizationId)
  const customerRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Customer deposit" }) })
  const vendorRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Vendor payout" }) })
  await expect(customerRow).toBeVisible()
  await expect(vendorRow).toBeVisible()
  await expect(page.locator(".transaction-table tbody tr")).toHaveCount(2)
  await customerRow.getByRole("button", { name: "Edit tags for Customer deposit" }).click()
  await customerRow.getByLabel("Tag entry for Customer deposit").fill("검토, urgent, 검토")
  await customerRow.getByLabel("Tag entry for Customer deposit").press("Enter")
  await page.getByRole("checkbox", { name: "Select row Customer deposit" }).check()
  await page.getByRole("checkbox", { name: "Select row Vendor payout" }).check()
  await page.getByLabel("Bulk tags for selected bank_transaction rows").fill("분류완료")
  await page.getByRole("button", { name: "Apply tags to selected rows" }).click()
  await expect(page.getByText("Applied to 2")).toBeVisible()

  // Then: tags persist after reload, DB assertions pass, and desktop tag evidence is captured.
  await page.reload()
  const persistedCustomerRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Customer deposit" }) })
  const persistedVendorRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Vendor payout" }) })
  await expect(persistedCustomerRow.getByText("검토", { exact: true })).toBeVisible()
  await expect(persistedCustomerRow.getByText("urgent", { exact: true })).toBeVisible()
  await expect(persistedCustomerRow.getByText("분류완료", { exact: true })).toBeVisible()
  await expect(persistedVendorRow.getByText("분류완료", { exact: true })).toBeVisible()
  await assertNoTextOverflow(page)
  await scrollToPageTop(page)
  await page.screenshot({ fullPage: true, path: ".omo/evidence/task-8-tags-1280.png" })
  const dbSummary = runCommand(["tsx", "scripts/qa/full-flow.ts", "assert"])
  writeFileSync(".omo/evidence/task-8-full-flow-db.txt", dbSummary, "utf8")
})

async function assertNoTextOverflow(page: Page): Promise<void> {
  const overflowingText = await page.locator("body *").evaluateAll((elements) => {
    const failures: string[] = []
    for (const element of elements) {
      if (!(element instanceof HTMLElement)) {
        continue
      }
      const text = element.innerText.trim()
      if (text.length === 0) {
        continue
      }
      const computedStyle = window.getComputedStyle(element)
      if (computedStyle.position === "absolute" || computedStyle.position === "fixed") {
        continue
      }
      if (element.scrollWidth > element.clientWidth + 1 && computedStyle.overflowX === "visible") {
        failures.push(text.slice(0, 80))
      }
    }
    return failures.slice(0, 10)
  })
  expect(overflowingText, `Text overflow/overlap candidates: ${overflowingText.join(" | ")}`).toEqual([])
}

async function scrollToPageTop(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })
}

function runCommand(args: readonly string[]): string {
  const command = process.platform === "win32" ? "cmd.exe" : "npx"
  const commandArgs = process.platform === "win32" ? ["/c", "npx.cmd", ...args] : [...args]
  return execFileSync(command, commandArgs, {
    encoding: "utf8"
  })
}
