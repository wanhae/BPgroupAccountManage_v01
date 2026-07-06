import { expect, test } from "@playwright/test"
import { execFileSync } from "node:child_process"
import { writeFileSync } from "node:fs"

const ORGANIZATION_NAME = "Upload API Transactions E2E"

test.beforeEach(async () => {
  seedTransactions("seed")
})

test.afterEach(async () => {
  seedTransactions("reset")
})

test("shows imported transaction rows as read-only raw table text", async ({ page }) => {
  // Given: tax invoice and bank transaction fixture rows exist in the app database.
  let dialogCount = 0
  page.on("dialog", async (dialog) => {
    dialogCount += 1
    await dialog.dismiss()
  })
  await page.setViewportSize({ width: 1280, height: 900 })

  // When: the user opens the transactions page, searches, sorts, and selects rows.
  await page.goto("/transactions")
  await expect(page.getByRole("heading", { name: "Transactions" })).toBeVisible()
  await expect(page.getByRole("tab", { name: "Tax invoices" })).toHaveAttribute("aria-selected", "true")
  await page.getByLabel("Organization").selectOption({ label: ORGANIZATION_NAME })
  await page.getByRole("button", { name: "Apply filters" }).click()
  const tableRows = page.locator(".transaction-table tbody tr")
  const betaCounterpartyCell = page.getByRole("cell", { exact: true, name: "Beta Materials" })
  await expect(tableRows).toHaveCount(2)
  await expect(betaCounterpartyCell).toBeVisible()
  await page.getByLabel("Search transactions").fill("Alpha")
  await page.getByRole("button", { name: "Apply filters" }).click()
  await expect(page.getByLabel("Search transactions")).toHaveValue("Alpha")
  await expect(page).toHaveURL(/search=Alpha/)
  await expect(tableRows).toHaveCount(1)
  await expect(betaCounterpartyCell).toHaveCount(0)
  const rawCounterpartyCell = page.getByRole("cell", { exact: true, name: "Alpha <script>alert(1)</script>" })
  await expect(rawCounterpartyCell).toBeVisible()
  await expect
    .poll(async () => rawCounterpartyCell.evaluate((element) => element.innerHTML))
    .toContain("&lt;script&gt;alert(1)&lt;/script&gt;")
  expect(dialogCount).toBe(0)
  await page.getByRole("button", { name: "Sort by write date" }).click()
  await page.getByRole("checkbox", { name: "Select row Alpha <script>alert(1)</script>" }).check()
  await expect(page.getByText("1 selected")).toBeVisible()

  // Then: raw date and amount cells are text-only, annotation columns are visually separated, and evidence is captured.
  const rawCells = page.locator("[data-raw-cell='true']")
  await expect(rawCells.first()).toBeVisible()
  await expect(rawCells.locator("input, textarea, select, [contenteditable='true']")).toHaveCount(0)
  writeFileSync(".omo/evidence/task-6-raw-readonly.txt", "tax raw cells contained zero editable controls\n", "utf8")
  await expect(page.getByRole("columnheader", { name: "Annotations" })).toBeVisible()
  await page.screenshot({ fullPage: true, path: ".omo/evidence/task-6-table-1280.png" })

  // When: the source tab switches to bank transactions and the user filters by summary.
  await page.getByRole("tab", { name: "Bank transactions" }).click()
  await expect(page.getByRole("tab", { name: "Bank transactions" })).toHaveAttribute("aria-selected", "true")
  await page.getByLabel("Search transactions").fill("Vendor")
  await page.getByRole("button", { name: "Apply filters" }).click()

  // Then: the bank row appears, pagination remains available, and raw bank cells are not editable controls.
  await expect(page.getByRole("cell", { exact: true, name: "Vendor payout" })).toBeVisible()
  await expect(page.getByText("Page 1 of 1")).toBeVisible()
  await expect(rawCells.locator("input, textarea, select, [contenteditable='true']")).toHaveCount(0)
  writeFileSync(".omo/evidence/task-6-raw-readonly.txt", "tax and bank raw cells contained zero editable controls\n", "utf8")
})

function seedTransactions(command: "seed" | "reset"): void {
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
