import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { GET as listBankTransactions } from "@/app/api/transactions/bank-transactions/route"
import { GET as listTaxInvoices } from "@/app/api/transactions/tax-invoices/route"
import { resetUploadApiState } from "./upload-test-helpers"
import {
  readJson,
  seedTransactionRows,
  type BankTransactionRow,
  type TaxInvoiceRow,
  type TransactionListResponse
} from "./transaction-test-helpers"

beforeEach(async () => {
  await resetUploadApiState()
})

afterEach(async () => {
  await resetUploadApiState()
})

describe("transaction read APIs", () => {
  it("returns paged tax invoices with raw fields and read-only annotation data", async () => {
    // Given: two imported tax invoices and a saved annotation for one row.
    const { taxInvoiceId } = await seedTransactionRows()

    // When: the tax invoice API is queried with search and sorting.
    const response = await listTaxInvoices(
      new Request("http://test.local/api/transactions/tax-invoices?page=1&pageSize=10&search=Alpha&sortBy=writeDate&sortDir=asc")
    )
    const body = await readJson<TransactionListResponse<TaxInvoiceRow>>(response)

    // Then: only the matching raw row is returned with annotation fields separated in the response.
    expect(response.status).toBe(200)
    expect(body.page).toBe(1)
    expect(body.pageSize).toBe(10)
    expect(body.totalRows).toBe(1)
    expect(body.rows).toHaveLength(1)
    expect(body.rows[0]).toEqual(
      expect.objectContaining({
        id: taxInvoiceId,
        sourceType: "tax_invoice",
        organizationName: "Upload API Transactions",
        writeDate: "2026-01-05T00:00:00.000Z",
        issueDate: "2026-01-06T00:00:00.000Z",
        invoiceDirection: "sales",
        counterpartyNameRaw: "Alpha <script>alert(1)</script>",
        itemName: "Consulting",
        supplyAmount: "1000",
        vatAmount: "100",
        totalAmount: "1100",
        annotation: expect.objectContaining({
          tags: ["review", "raw-safe"],
          categoryL1: "Revenue",
          categoryL2: null,
          cashflowClass: null,
          memo: "Rendered as text"
        })
      })
    )
  })

  it("returns paged bank transactions and filters by summary text", async () => {
    // Given: imported bank transaction rows.
    const { bankTransactionId } = await seedTransactionRows()

    // When: the bank transaction API is queried with a summary search term.
    const response = await listBankTransactions(
      new Request("http://test.local/api/transactions/bank-transactions?page=1&pageSize=5&search=Vendor&sortBy=transactionAt&sortDir=desc")
    )
    const body = await readJson<TransactionListResponse<BankTransactionRow>>(response)

    // Then: the matching bank transaction row is returned with raw amount fields serialized as strings.
    expect(response.status).toBe(200)
    expect(body.totalRows).toBe(1)
    expect(body.pageCount).toBe(1)
    expect(body.rows).toEqual([
      expect.objectContaining({
        id: bankTransactionId,
        sourceType: "bank_transaction",
        organizationName: "Upload API Transactions",
        transactionAt: "2026-01-08T10:30:00.000Z",
        bankName: "Bank A",
        accountNumber: "111-222",
        accountAlias: "Main",
        depositAmount: "0",
        withdrawalAmount: "2200",
        signedAmount: "-2200",
        balanceAfter: "8800",
        summary: "Vendor payout",
        transactionType: "withdrawal",
        annotation: expect.objectContaining({ tags: [] })
      })
    ])
  })

  it("rejects malformed pagination and sort query parameters", async () => {
    // Given: imported transaction rows exist.
    await seedTransactionRows()

    // When: invalid page and sort parameters are sent.
    const pageResponse = await listTaxInvoices(
      new Request("http://test.local/api/transactions/tax-invoices?page=0&pageSize=10")
    )
    const sortResponse = await listBankTransactions(
      new Request("http://test.local/api/transactions/bank-transactions?sortBy=counterpartyNameRaw")
    )
    const pageBody = await readJson<{ readonly error: string }>(pageResponse)
    const sortBody = await readJson<{ readonly error: string }>(sortResponse)

    // Then: both boundaries reject the malformed query before reaching data access.
    expect(pageResponse.status).toBe(400)
    expect(sortResponse.status).toBe(400)
    expect(pageBody.error).toContain("Invalid")
    expect(sortBody.error).toContain("Invalid")
  })
})
