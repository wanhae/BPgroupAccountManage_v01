# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: full-flow.spec.ts >> drives upload import table and tag annotations through the production UI
- Location: tests\e2e\full-flow.spec.ts:21:5

# Error details

```
Error: Command failed: cmd.exe /c npx.cmd tsx scripts/qa/full-flow.ts assert
(node:30476) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:30224) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32552) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
expected tax fixture counterparties Alpha Co|Beta Co, found 

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - banner:
    - navigation "Primary navigation" [ref=e2]:
      - link "BP 그룹 계정 관리 home" [ref=e3] [cursor=pointer]:
        - /url: /
        - text: BP
      - generic [ref=e4]:
        - link "Upload Center" [ref=e5] [cursor=pointer]:
          - /url: /uploads
          - img [ref=e6]
          - generic [ref=e9]: Upload Center
        - link "Transactions" [ref=e10] [cursor=pointer]:
          - /url: /transactions
          - img [ref=e11]
          - generic [ref=e13]: Transactions
  - main [ref=e14]:
    - region "Transactions" [ref=e15]:
      - generic [ref=e16]:
        - generic [ref=e17]:
          - generic [ref=e20]: Actual data
          - heading "Transactions" [level=1] [ref=e21]
        - paragraph [ref=e22]: 2 rows available from imported Excel data.
      - tablist "Transaction source" [ref=e23]:
        - tab "Tax invoices" [ref=e24] [cursor=pointer]
        - tab "Bank transactions" [selected] [ref=e25] [cursor=pointer]
      - generic [ref=e26]:
        - generic [ref=e27]:
          - generic [ref=e28]: Search
          - searchbox "Search transactions" [ref=e29]: Bank A
        - generic [ref=e30]:
          - generic [ref=e31]: Organization
          - combobox "Organization" [ref=e32]:
            - option "All organizations"
            - option "Task 8 Full Flow" [selected]
            - option "바이오로지스"
            - option "바이오피아"
        - generic [ref=e33]:
          - generic [ref=e34]: Amount type
          - combobox "Amount type" [ref=e35]:
            - option "All amounts" [selected]
            - option "Deposits"
            - option "Withdrawals"
        - button "Apply filters" [ref=e36]
        - link "Reset" [ref=e37] [cursor=pointer]:
          - /url: /transactions?source=bank_transaction
      - generic [ref=e38]:
        - generic [ref=e39]: Page 1 of 1
        - generic [ref=e40]: 0 selected
      - region "Bulk tag application" [ref=e41]:
        - generic [ref=e42]:
          - generic [ref=e43]: Bulk tags
          - textbox "Bulk tags for selected bank_transaction rows" [disabled] [ref=e44]:
            - /placeholder: Select rows first
        - button "Apply tags to selected rows" [disabled] [ref=e45]:
          - img [ref=e46]
          - text: Apply tags to selected rows
      - table [ref=e48]:
        - rowgroup [ref=e49]:
          - row "Raw data Annotations" [ref=e50]:
            - columnheader [ref=e51]
            - columnheader "Raw data" [ref=e52]
            - columnheader "Annotations" [ref=e53]
          - row "Select all rows Sort by transaction date Desc Sort by bank Account Alias Sort by deposit amount Sort by withdrawal amount Sort by signed amount Balance Sort by summary Type Tags Category Cashflow Memo" [ref=e54]:
            - columnheader "Select all rows" [ref=e55]:
              - checkbox "Select all rows" [ref=e56]
            - columnheader "Sort by transaction date Desc" [ref=e57]:
              - button "Sort by transaction date Desc" [ref=e58] [cursor=pointer]:
                - generic [ref=e59]: Transaction at
                - generic [ref=e60]: Desc
            - columnheader "Sort by bank" [ref=e61]:
              - button "Sort by bank" [ref=e62] [cursor=pointer]:
                - generic [ref=e63]: Bank
            - columnheader "Account" [ref=e64]
            - columnheader "Alias" [ref=e65]
            - columnheader "Sort by deposit amount" [ref=e66]:
              - button "Sort by deposit amount" [ref=e67] [cursor=pointer]:
                - generic [ref=e68]: Deposit
            - columnheader "Sort by withdrawal amount" [ref=e69]:
              - button "Sort by withdrawal amount" [ref=e70] [cursor=pointer]:
                - generic [ref=e71]: Withdrawal
            - columnheader "Sort by signed amount" [ref=e72]:
              - button "Sort by signed amount" [ref=e73] [cursor=pointer]:
                - generic [ref=e74]: Signed
            - columnheader "Balance" [ref=e75]
            - columnheader "Sort by summary" [ref=e76]:
              - button "Sort by summary" [ref=e77] [cursor=pointer]:
                - generic [ref=e78]: Summary
            - columnheader "Type" [ref=e79]
            - columnheader "Tags" [ref=e80]
            - columnheader "Category" [ref=e81]
            - columnheader "Cashflow" [ref=e82]
            - columnheader "Memo" [ref=e83]
        - rowgroup [ref=e84]:
          - row "Select row Vendor payout 2026. 3. 2. 오전 12:00 Bank A 111222 Main 0 2,000 -2,000 13,000 Vendor payout 출금 Tags for Vendor payout Edit tags for Vendor payout" [ref=e85]:
            - cell "Select row Vendor payout" [ref=e86]:
              - checkbox "Select row Vendor payout" [ref=e87]
            - cell "2026. 3. 2. 오전 12:00" [ref=e88]
            - cell "Bank A" [ref=e89]
            - cell "111222" [ref=e90]
            - cell "Main" [ref=e91]
            - cell "0" [ref=e92]
            - cell "2,000" [ref=e93]
            - cell "-2,000" [ref=e94]
            - cell "13,000" [ref=e95]
            - cell "Vendor payout" [ref=e96]
            - cell "출금" [ref=e97]
            - cell "Tags for Vendor payout Edit tags for Vendor payout" [ref=e98]:
              - generic [ref=e99]:
                - generic "Tags for Vendor payout" [ref=e100]:
                  - generic [ref=e101]: 분류완료
                - button "Edit tags for Vendor payout" [ref=e103]:
                  - img [ref=e104]
                  - text: Edit
            - cell [ref=e107]
            - cell [ref=e108]
            - cell [ref=e109]
          - row "Select row Customer deposit 2026. 3. 1. 오전 10:30 Bank A 111222 Main 5,000 0 5,000 15,000 Customer deposit 입금 Tags for Customer deposit Edit tags for Customer deposit" [ref=e110]:
            - cell "Select row Customer deposit" [ref=e111]:
              - checkbox "Select row Customer deposit" [ref=e112]
            - cell "2026. 3. 1. 오전 10:30" [ref=e113]
            - cell "Bank A" [ref=e114]
            - cell "111222" [ref=e115]
            - cell "Main" [ref=e116]
            - cell "5,000" [ref=e117]
            - cell "0" [ref=e118]
            - cell "5,000" [ref=e119]
            - cell "15,000" [ref=e120]
            - cell "Customer deposit" [ref=e121]
            - cell "입금" [ref=e122]
            - cell "Tags for Customer deposit Edit tags for Customer deposit" [ref=e123]:
              - generic [ref=e124]:
                - generic "Tags for Customer deposit" [ref=e125]:
                  - generic [ref=e126]: 검토
                  - generic [ref=e127]: urgent
                  - generic [ref=e128]: 분류완료
                - button "Edit tags for Customer deposit" [ref=e130]:
                  - img [ref=e131]
                  - text: Edit
            - cell [ref=e134]
            - cell [ref=e135]
            - cell [ref=e136]
      - generic [ref=e137]:
        - button "Previous" [disabled] [ref=e138]:
          - img [ref=e139]
          - text: Previous
        - combobox "Rows per page" [ref=e141]:
          - option "10 rows"
          - option "20 rows" [selected]
          - option "50 rows"
        - button "Next" [disabled] [ref=e142]:
          - text: Next
          - img [ref=e143]
  - alert [ref=e145]
```

# Test source

```ts
  35  |   await expect(page.getByTestId("duplicate-row-count")).toContainText("0")
  36  |   await expect(page.getByTestId("error-row-count")).toContainText("0")
  37  |   await expect(page.getByRole("cell", { name: "Alpha Co" })).toBeVisible()
  38  |   await assertNoTextOverflow(page)
  39  |   await scrollToPageTop(page)
  40  |   await page.screenshot({ fullPage: false, path: ".omo/evidence/task-8-upload-375.png" })
  41  |   await page.getByRole("button", { name: "Confirm import" }).click()
  42  |   await expect(page.getByText("Imported 2 of 2 rows.")).toBeVisible()
  43  |   await page.getByLabel("Excel workbook").setInputFiles(sampleTaxWorkbook)
  44  |   await page.getByRole("button", { name: "Preview workbook" }).click()
  45  |   await expect(page.getByTestId("new-row-count")).toContainText("0")
  46  |   await expect(page.getByTestId("duplicate-row-count")).toContainText("2")
  47  |   await expect(page.getByRole("button", { name: "Confirm import" })).toBeDisabled()
  48  | 
  49  |   // When: bank transactions are uploaded and imported from the same browser journey.
  50  |   await page.getByLabel("Source type").selectOption("bank_transaction")
  51  |   await page.getByLabel("Excel workbook").setInputFiles(sampleBankWorkbook)
  52  |   await page.getByRole("button", { name: "Preview workbook" }).click()
  53  |   await expect(page.getByRole("cell", { name: "Customer deposit" })).toBeVisible()
  54  |   await page.getByRole("button", { name: "Confirm import" }).click()
  55  |   await expect(page.getByText("Imported 2 of 2 rows.")).toBeVisible()
  56  | 
  57  |   // Then: imported tax rows render as read-only text at tablet width.
  58  |   await page.setViewportSize({ width: 768, height: 900 })
  59  |   await page.goto(`/transactions?source=tax_invoice&organizationId=${fullFlowOrganizationId}&search=Co`)
  60  |   await expect(page.getByLabel("Organization")).toHaveValue(fullFlowOrganizationId)
  61  |   await expect(page.getByRole("cell", { exact: true, name: "Alpha Co" })).toBeVisible()
  62  |   await expect(page.getByRole("cell", { exact: true, name: "Beta Co" })).toBeVisible()
  63  |   await expect(page.locator(".transaction-table tbody tr")).toHaveCount(2)
  64  |   await expect(page.locator("[data-raw-cell='true']").locator("input, textarea, select, [contenteditable='true']")).toHaveCount(0)
  65  |   await assertNoTextOverflow(page)
  66  |   await scrollToPageTop(page)
  67  |   await page.screenshot({ fullPage: true, path: ".omo/evidence/task-8-table-768.png" })
  68  | 
  69  |   // When: one bank row gets tags, then both visible bank rows receive a bulk tag.
  70  |   await page.setViewportSize({ width: 1280, height: 900 })
  71  |   await page.goto(`/transactions?source=bank_transaction&organizationId=${fullFlowOrganizationId}&search=Bank%20A`)
  72  |   await expect(page.getByLabel("Organization")).toHaveValue(fullFlowOrganizationId)
  73  |   const customerRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Customer deposit" }) })
  74  |   const vendorRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Vendor payout" }) })
  75  |   await expect(customerRow).toBeVisible()
  76  |   await expect(vendorRow).toBeVisible()
  77  |   await expect(page.locator(".transaction-table tbody tr")).toHaveCount(2)
  78  |   await customerRow.getByRole("button", { name: "Edit tags for Customer deposit" }).click()
  79  |   await customerRow.getByLabel("Tag entry for Customer deposit").fill("검토, urgent, 검토")
  80  |   await customerRow.getByLabel("Tag entry for Customer deposit").press("Enter")
  81  |   await page.getByRole("checkbox", { name: "Select row Customer deposit" }).check()
  82  |   await page.getByRole("checkbox", { name: "Select row Vendor payout" }).check()
  83  |   await page.getByLabel("Bulk tags for selected bank_transaction rows").fill("분류완료")
  84  |   await page.getByRole("button", { name: "Apply tags to selected rows" }).click()
  85  |   await expect(page.getByText("Applied to 2")).toBeVisible()
  86  | 
  87  |   // Then: tags persist after reload, DB assertions pass, and desktop tag evidence is captured.
  88  |   await page.reload()
  89  |   const persistedCustomerRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Customer deposit" }) })
  90  |   const persistedVendorRow = page.locator("tbody tr").filter({ has: page.getByRole("cell", { exact: true, name: "Vendor payout" }) })
  91  |   await expect(persistedCustomerRow.getByText("검토", { exact: true })).toBeVisible()
  92  |   await expect(persistedCustomerRow.getByText("urgent", { exact: true })).toBeVisible()
  93  |   await expect(persistedCustomerRow.getByText("분류완료", { exact: true })).toBeVisible()
  94  |   await expect(persistedVendorRow.getByText("분류완료", { exact: true })).toBeVisible()
  95  |   await assertNoTextOverflow(page)
  96  |   await scrollToPageTop(page)
  97  |   await page.screenshot({ fullPage: true, path: ".omo/evidence/task-8-tags-1280.png" })
  98  |   const dbSummary = runCommand(["tsx", "scripts/qa/full-flow.ts", "assert"])
  99  |   writeFileSync(".omo/evidence/task-8-full-flow-db.txt", dbSummary, "utf8")
  100 | })
  101 | 
  102 | async function assertNoTextOverflow(page: Page): Promise<void> {
  103 |   const overflowingText = await page.locator("body *").evaluateAll((elements) => {
  104 |     const failures: string[] = []
  105 |     for (const element of elements) {
  106 |       if (!(element instanceof HTMLElement)) {
  107 |         continue
  108 |       }
  109 |       const text = element.innerText.trim()
  110 |       if (text.length === 0) {
  111 |         continue
  112 |       }
  113 |       const computedStyle = window.getComputedStyle(element)
  114 |       if (computedStyle.position === "absolute" || computedStyle.position === "fixed") {
  115 |         continue
  116 |       }
  117 |       if (element.scrollWidth > element.clientWidth + 1 && computedStyle.overflowX === "visible") {
  118 |         failures.push(text.slice(0, 80))
  119 |       }
  120 |     }
  121 |     return failures.slice(0, 10)
  122 |   })
  123 |   expect(overflowingText, `Text overflow/overlap candidates: ${overflowingText.join(" | ")}`).toEqual([])
  124 | }
  125 | 
  126 | async function scrollToPageTop(page: Page): Promise<void> {
  127 |   await page.evaluate(() => {
  128 |     window.scrollTo(0, 0)
  129 |   })
  130 | }
  131 | 
  132 | function runCommand(args: readonly string[]): string {
  133 |   const command = process.platform === "win32" ? "cmd.exe" : "npx"
  134 |   const commandArgs = process.platform === "win32" ? ["/c", "npx.cmd", ...args] : [...args]
> 135 |   return execFileSync(command, commandArgs, {
      |                      ^ Error: Command failed: cmd.exe /c npx.cmd tsx scripts/qa/full-flow.ts assert
  136 |     encoding: "utf8"
  137 |   })
  138 | }
  139 | 
```