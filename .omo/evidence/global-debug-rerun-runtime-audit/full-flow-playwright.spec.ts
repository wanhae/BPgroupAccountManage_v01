import { appendFileSync } from "node:fs"
import { join, resolve } from "node:path"

import { expect, test } from "@playwright/test"

const baseUrl = process.env["QA_BASE_URL"] ?? "http://localhost:3107"
const evidenceDir = resolve(process.env["QA_EVIDENCE_DIR"] ?? ".omo/evidence/global-debug-rerun-runtime-audit")
const actionLog = join(evidenceDir, "13-playwright-action-log.txt")

function log(message: string): void {
  appendFileSync(actionLog, `${new Date().toISOString()} ${message}\n`)
}

test("full upload and bank tag flow", async ({ page }) => {
  page.on("console", (message) => log(`browser-console ${message.type()} ${message.text()}`))
  page.on("pageerror", (error) => log(`page-error ${error.message}`))
  page.on("requestfailed", (request) => log(`request-failed ${request.url()} ${request.failure()?.errorText ?? ""}`))
  page.on("response", async (response) => {
    if (!response.ok()) {
      log(`network ${response.status()} ${response.url()} ${await response.text().catch(() => "<body read failed>")}`)
    }
  })

  log(`goto ${baseUrl}/uploads`)
  await page.goto(`${baseUrl}/uploads`)
  await expect(page.getByRole("heading", { name: "Upload Center" })).toBeVisible()
  await page.getByLabel("Organization").selectOption({ label: "Task 8 Full Flow" })

  log("upload tax xlsx through browser form")
  await page.getByLabel("Source type").selectOption({ label: "Tax invoice" })
  await page.getByLabel("Excel workbook").setInputFiles(join(evidenceDir, "sample-tax.xlsx"))
  await page.getByRole("button", { name: "Preview workbook" }).click()
  await expect(page.getByText("Alpha Co")).toBeVisible()
  await expect(page.getByTestId("new-row-count").getByText("2")).toBeVisible()
  await page.getByRole("button", { name: "Confirm import" }).click()
  await expect(page.getByText("Imported 2 of 2 rows.")).toBeVisible()

  log("upload bank xlsx through browser form")
  await page.getByLabel("Source type").selectOption({ label: "Bank transaction" })
  await page.getByLabel("Excel workbook").setInputFiles(join(evidenceDir, "sample-bank.xlsx"))
  await page.getByRole("button", { name: "Preview workbook" }).click()
  await expect(page.getByText("Customer deposit")).toBeVisible()
  await expect(page.getByTestId("new-row-count").getByText("2")).toBeVisible()
  await page.getByRole("button", { name: "Confirm import" }).click()
  await expect(page.getByText("Imported 2 of 2 rows.")).toBeVisible()
  await page.screenshot({ path: join(evidenceDir, "13-playwright-uploads.png"), fullPage: true })

  log(`goto ${baseUrl}/transactions?source=bank_transaction&pageSize=10`)
  await page.goto(`${baseUrl}/transactions?source=bank_transaction&pageSize=10`)
  await expect(page.getByRole("heading", { name: "Transactions" })).toBeVisible()
  await expect(page.getByText("2 rows available from imported Excel data.")).toBeVisible()
  await expect(page.getByText("Customer deposit")).toBeVisible()
  await expect(page.getByText("Vendor payout")).toBeVisible()

  log("apply bulk and single-row bank tags")
  await page.getByLabel("Select all rows").check()
  await page.getByLabel("Bulk tags for selected bank_transaction rows").fill("분류완료")
  await page.getByRole("button", { name: "Apply tags to selected rows" }).click()
  await expect(page.getByText("Applied to 2")).toBeVisible()
  await page.getByLabel("Edit tags for Customer deposit").click()
  await page.getByLabel("Tag entry for Customer deposit").fill("검토, urgent")
  await page.getByLabel("Save tags for Customer deposit").click()
  await expect(page.getByText("Saved").first()).toBeVisible()
  await expect(page.getByText("분류완료").first()).toBeVisible()
  await expect(page.getByText("검토").first()).toBeVisible()
  await expect(page.getByText("urgent").first()).toBeVisible()
  await page.screenshot({ path: join(evidenceDir, "13-playwright-transactions.png"), fullPage: true })
})
