import { expect, test } from "@playwright/test"
import { execFileSync } from "node:child_process"
import { writeFileSync } from "node:fs"

const ORGANIZATION_NAME = "Upload API Transactions E2E"

test.beforeEach(async () => {
  runTagCommand("seed")
})

test.afterEach(async () => {
  runTagCommand("reset")
})

test("edits one bank row tag and applies bulk tags to visible selected bank rows", async ({ page }) => {
  // Given: bank transaction fixture rows are visible in the transaction table.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/transactions?source=bank_transaction")
  await page.getByLabel("Organization").selectOption({ label: ORGANIZATION_NAME })
  await page.getByRole("button", { name: "Apply filters" }).click()
  await expect(page.getByRole("cell", { exact: true, name: "Vendor payout" })).toBeVisible()
  await expect(page.getByRole("cell", { exact: true, name: "Customer deposit" })).toBeVisible()

  // When: one bank row receives comma-entered tags and selected visible bank rows receive a bulk tag.
  const vendorRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Vendor payout" }) })
  await vendorRow.getByRole("button", { name: "Edit tags for Vendor payout" }).click()
  await vendorRow.getByLabel("Tag entry for Vendor payout").fill("검토, urgent, 검토")
  await vendorRow.getByLabel("Tag entry for Vendor payout").press("Enter")
  await expect(vendorRow.getByText("검토")).toBeVisible()
  await expect(vendorRow.getByText("urgent")).toBeVisible()
  const customerCheckbox = page.getByRole("checkbox", { name: "Select row Customer deposit" })
  const vendorCheckbox = page.getByRole("checkbox", { name: "Select row Vendor payout" })
  await customerCheckbox.check()
  await vendorCheckbox.check()
  await expect(customerCheckbox).toBeChecked()
  await expect(vendorCheckbox).toBeChecked()
  await expect(page.getByText("2 selected", { exact: true })).toBeVisible()
  await page.getByLabel("Bulk tags for selected bank_transaction rows").fill("분류완료")
  await page.getByRole("button", { name: "Apply tags to selected rows" }).click()
  await expect(page.getByText("Applied to 2")).toBeVisible()

  // Then: tags persist after reload, both selected bank rows received the bulk tag, and evidence is captured.
  await page.reload()
  await page.getByLabel("Organization").selectOption({ label: ORGANIZATION_NAME })
  await page.getByRole("button", { name: "Apply filters" }).click()
  const persistedVendorRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Vendor payout" }) })
  const persistedCustomerRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Customer deposit" }) })
  await expect(persistedVendorRow.getByText("검토", { exact: true })).toBeVisible()
  await expect(persistedVendorRow.getByText("분류완료", { exact: true })).toBeVisible()
  await expect(persistedCustomerRow.getByText("분류완료", { exact: true })).toBeVisible()
  await page.screenshot({ fullPage: true, path: ".omo/evidence/task-7-tags-1280.png" })
  writeFileSync(".omo/evidence/task-7-tags-manual.txt", "single and bulk bank tags persisted after reload\n", "utf8")
})

function runTagCommand(command: "seed" | "reset"): void {
  execFileSync(seedCommand(), seedArgs(command), {
    stdio: "inherit"
  })
}

function seedCommand(): string {
  return process.platform === "win32" ? "cmd.exe" : "npx"
}

function seedArgs(command: "seed" | "reset"): readonly string[] {
  return process.platform === "win32"
    ? ["/c", "npx.cmd", "tsx", "scripts/qa/seed-transactions-e2e.ts", command]
    : ["tsx", "scripts/qa/seed-transactions-e2e.ts", command]
}
