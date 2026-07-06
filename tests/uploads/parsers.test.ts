import { Buffer } from "node:buffer"

import { describe, expect, it } from "vitest"
import ExcelJS from "exceljs"

import { MissingRequiredColumnError, MissingWorksheetError } from "@/features/uploads/parse-workbook"
import { parseBankTransactionsWorkbook } from "@/features/uploads/parse-bank-transactions"
import { parseTaxInvoicesWorkbook } from "@/features/uploads/parse-tax-invoices"

const ORGANIZATION_ID = "org_bp_001"
const INTEGRATED_BANK_SHEET_NAME = "통합 거래내역"
const TAX_KOREAN_HEADERS = [
  "작성일자",
  "발급일자",
  "매출/매입 유형",
  "거래처명",
  "거래처 사업자번호",
  "대표 품목",
  "공급가액",
  "세액",
  "합계금액"
] as const
const TAX_KOREAN_ALTERNATE_HEADERS = TAX_KOREAN_HEADERS.map((header) => {
  const aliases: Partial<Record<string, string>> = { "매출/매입 유형": "매출매입", "거래처 사업자번호": "사업자번호", "대표 품목": "품목명" }
  return aliases[header] ?? header
})
const TAX_CANONICAL_HEADERS = [
  "write_date",
  "issue_date",
  "invoice_direction",
  "counterparty_name",
  "business_number",
  "item_name",
  "supply_amount",
  "vat_amount",
  "total_amount"
] as const
const BANK_KOREAN_HEADERS = [
  "거래일시",
  "은행명",
  "계좌번호",
  "계좌 별칭",
  "입금액",
  "출금액",
  "거래후잔액",
  "적요",
  "거래유형"
] as const
const BANK_KOREAN_ALTERNATE_HEADERS = BANK_KOREAN_HEADERS.map((header) => {
  const aliases: Partial<Record<string, string>> = { "은행명": "은행", "계좌 별칭": "계좌명" }
  return aliases[header] ?? header
})
const BANK_CANONICAL_HEADERS = [
  "transaction_at",
  "bank_name",
  "account_number",
  "account_alias",
  "deposit_amount",
  "withdrawal_amount",
  "balance_after",
  "summary",
  "transaction_type"
] as const

type WorkbookSheet = {
  readonly name: string
  readonly rows: readonly (readonly unknown[])[]
}

async function workbookBuffer(sheets: readonly WorkbookSheet[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.name)
    for (const row of sheet.rows) {
      worksheet.addRow([...row])
    }
  }

  const output = await workbook.xlsx.writeBuffer()
  return Buffer.from(output)
}

describe("Excel upload parsers", () => {
  it("parses tax invoice rows from every sheet and normalizes dates, money, and hashes", async () => {
    // Given: a tax invoice workbook with equivalent invoice rows spread across two sheets.
    const workbook = await workbookBuffer([
      {
        name: "January",
        rows: [
          TAX_KOREAN_HEADERS,
          ["2026.01.01", "2026-01-02", "매출", "Alpha Co", "123-45-67890", "Service A", "1,000", "100", "1,100"]
        ]
      },
      {
        name: "February",
        rows: [
          TAX_CANONICAL_HEADERS,
          ["2026/01/01", "2026/01/02", "sales", "Alpha Co", "1234567890", "Service A", 1000, 100, 1100]
        ]
      },
      {
        name: "March",
        rows: [
          TAX_KOREAN_ALTERNATE_HEADERS,
          ["2026.01.01", "2026.01.02", "매출", "Alpha Co", "1234567890", "Service A", 1000, 100, 1100]
        ]
      }
    ])

    // When: the workbook is parsed for one organization.
    const result = await parseTaxInvoicesWorkbook(workbook, { organizationId: ORGANIZATION_ID })
    const first = result.rows[0]
    const second = result.rows[1]
    const third = result.rows[2]

    // Then: all sheets are read and semantically equivalent rows hash identically.
    expect(result.errors).toEqual([])
    expect(result.rows).toHaveLength(3)
    expect(first).toBeDefined()
    expect(second).toBeDefined()
    expect(third).toBeDefined()
    if (first === undefined || second === undefined || third === undefined) {
      throw new Error("expected parsed tax rows")
    }
    expect(first).toMatchObject({
      sheetName: "January",
      rowNumber: 2,
      writeDate: "2026-01-01",
      issueDate: "2026-01-02",
      invoiceDirection: "sales",
      counterpartyBusinessNumber: "1234567890",
      supplyAmount: "1000",
      vatAmount: "100",
      totalAmount: "1100"
    })
    expect(first.rowHash).toMatch(/^[a-f0-9]{64}$/)
    expect(first.rowHash).toBe(second.rowHash)
    expect(first.rowHash).toBe(third.rowHash)
  })

  it("uses the integrated tax sheet when a real download includes sales, purchase, and metadata sheets", async () => {
    // Given: a real tax download shape with a canonical all-rows sheet plus derived and metadata sheets.
    const workbook = await workbookBuffer([
      {
        name: "전체",
        rows: [
          [
            "발급일자",
            "작성일자",
            "매출 매입 유형",
            "과세 유형",
            "거래처 상호",
            "거래처 사업자등록번호",
            "대표 품목",
            "공급가액",
            "세액",
            "합계금액"
          ],
          ["2026-06-29", "2026-06-29", "매출", "일반", "Alpha Co", "123-45-67890", "Service A", 1000, 100, 1100]
        ]
      },
      {
        name: "매출",
        rows: [
          TAX_KOREAN_HEADERS,
          ["2026-06-29", "2026-06-29", "매출", "Alpha Co", "123-45-67890", "Service A", 1000, 100, 1100]
        ]
      },
      {
        name: "메타정보",
        rows: [
          ["세금계산서"],
          ["메타 정보"],
          [],
          ["워크스페이스", "바이오피아"]
        ]
      }
    ])

    // When: the workbook is parsed for one organization.
    const result = await parseTaxInvoicesWorkbook(workbook, { organizationId: ORGANIZATION_ID })

    // Then: only the integrated sheet is imported and metadata sheets are ignored.
    expect(result.errors).toEqual([])
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      sheetName: "전체",
      invoiceDirection: "sales",
      counterpartyNameRaw: "Alpha Co",
      counterpartyBusinessNumber: "1234567890",
      itemName: "Service A"
    })
  })

  it("parses bank transactions only from the integrated sheet and normalizes signed amount hashes", async () => {
    // Given: a bank workbook with a decoy sheet and the required integrated transaction sheet.
    const workbook = await workbookBuffer([
      {
        name: "Ignore me",
        rows: [["transaction_at"], ["2026-01-01"]]
      },
      {
        name: INTEGRATED_BANK_SHEET_NAME,
        rows: [
          BANK_KOREAN_HEADERS,
          ["2026-02-03 09:15:00", "Bank A", "111-222", "Main", "5,000", "", "15,000", "Customer deposit", "deposit"],
          ["2026/02/04", "Bank A", "111222", "Main", "", "2,000", "13,000", "Vendor payout", "withdrawal"]
        ]
      }
    ])

    // When: the workbook is parsed for one organization.
    const result = await parseBankTransactionsWorkbook(workbook, { organizationId: ORGANIZATION_ID })
    const deposit = result.rows[0]
    const withdrawal = result.rows[1]

    // Then: only integrated-sheet rows are parsed and amount signs are derived from normalized money.
    expect(result.errors).toEqual([])
    expect(result.rows).toHaveLength(2)
    expect(deposit).toBeDefined()
    expect(withdrawal).toBeDefined()
    if (deposit === undefined || withdrawal === undefined) {
      throw new Error("expected parsed bank rows")
    }
    expect(deposit).toMatchObject({
      sheetName: INTEGRATED_BANK_SHEET_NAME,
      rowNumber: 2,
      transactionAt: "2026-02-03T09:15:00.000Z",
      bankName: "Bank A",
      accountNumber: "111222",
      accountAlias: "Main",
      depositAmount: "5000",
      withdrawalAmount: "0",
      signedAmount: "5000",
      balanceAfter: "15000"
    })
    expect(withdrawal.signedAmount).toBe("-2000")
    expect(deposit.rowHash).toMatch(/^[a-f0-9]{64}$/)
  })

  it("uses transaction type as the bank summary when a real bank row has an empty summary", async () => {
    // Given: a bank workbook row with an empty summary but a populated transaction type.
    const workbook = await workbookBuffer([
      {
        name: INTEGRATED_BANK_SHEET_NAME,
        rows: [
          BANK_KOREAN_HEADERS,
          ["2026-06-20 02:59", "KEB하나", "145-910026-22404", "Main", "124", "", "499043", "", "예금이자"]
        ]
      }
    ])

    // When: the workbook is parsed for one organization.
    const result = await parseBankTransactionsWorkbook(workbook, { organizationId: ORGANIZATION_ID })

    // Then: the row remains valid and summary falls back to transaction type.
    expect(result.errors).toEqual([])
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      summary: "예금이자",
      transactionType: "예금이자"
    })
  })

  it("keeps bank row hashes stable for equivalent normalized duplicate fields", async () => {
    // Given: two bank workbooks with the same PRD duplicate fields in different display formats.
    const firstWorkbook = await workbookBuffer([
      {
        name: INTEGRATED_BANK_SHEET_NAME,
        rows: [
          BANK_CANONICAL_HEADERS,
          ["2026-02-03 09:15:00", "Bank A", "111-222", "Main", "5,000", "", "15,000", "Customer deposit", "deposit"]
        ]
      }
    ])
    const secondWorkbook = await workbookBuffer([
      {
        name: INTEGRATED_BANK_SHEET_NAME,
        rows: [
          BANK_KOREAN_ALTERNATE_HEADERS,
          ["2026/02/03 09:15:00", "Bank A", "111222", "Main", 5000, 0, 15000, "Customer deposit", "deposit"]
        ]
      }
    ])

    // When: both workbooks are parsed for the same organization.
    const first = (await parseBankTransactionsWorkbook(firstWorkbook, { organizationId: ORGANIZATION_ID })).rows[0]
    const second = (await parseBankTransactionsWorkbook(secondWorkbook, { organizationId: ORGANIZATION_ID })).rows[0]

    // Then: their normalized PRD duplicate fields produce the same row hash.
    expect(first).toBeDefined()
    expect(second).toBeDefined()
    if (first === undefined || second === undefined) {
      throw new Error("expected parsed bank rows")
    }
    expect(first.rowHash).toBe(second.rowHash)
  })

  it("fails clearly when the bank workbook is missing the integrated sheet", async () => {
    // Given: a bank workbook without the required integrated sheet.
    const workbook = await workbookBuffer([
      {
        name: "Other",
        rows: [["transaction_at"], ["2026-01-01"]]
      }
    ])

    // When: the workbook is parsed as bank transactions.
    const parse = async () => parseBankTransactionsWorkbook(workbook, { organizationId: ORGANIZATION_ID })

    // Then: a typed missing-sheet error names the required sheet.
    await expect(parse()).rejects.toThrow(MissingWorksheetError)
    await expect(parse()).rejects.toThrow(`missing required worksheet: ${INTEGRATED_BANK_SHEET_NAME}`)
  })

  it("fails clearly when required headers are missing", async () => {
    // Given: a tax workbook with no recognizable issue-date column.
    const workbook = await workbookBuffer([
      {
        name: "Tax",
        rows: [
          TAX_CANONICAL_HEADERS.filter((header) => header !== "issue_date"),
          ["2026-01-01", "sales", "Alpha Co", "1234567890", "Service A", 1000, 100, 1100]
        ]
      }
    ])

    // When: the incomplete workbook is parsed.
    const parse = async () => parseTaxInvoicesWorkbook(workbook, { organizationId: ORGANIZATION_ID })

    // Then: a typed required-column error identifies the canonical field.
    await expect(parse()).rejects.toThrow(MissingRequiredColumnError)
    await expect(parse()).rejects.toThrow("missing required column for issue_date")
  })

  it("returns row-level validation errors with row number, field, and reason", async () => {
    // Given: a tax workbook row with invalid direction, missing counterparty, and bad money.
    const workbook = await workbookBuffer([
      {
        name: "Tax",
        rows: [
          TAX_CANONICAL_HEADERS,
          ["not a date", "2026-01-02", "unknown", "", "1234567890", "Service A", "abc", 100, 1100]
        ]
      }
    ])

    // When: the workbook is parsed.
    const result = await parseTaxInvoicesWorkbook(workbook, { organizationId: ORGANIZATION_ID })

    // Then: the invalid row is not normalized and each validation problem carries location details.
    expect(result.rows).toEqual([])
    expect(result.errors).toEqual(
      expect.arrayContaining([
        { sheetName: "Tax", rowNumber: 2, field: "write_date", reason: "Expected a valid date." },
        {
          sheetName: "Tax",
          rowNumber: 2,
          field: "invoice_direction",
          reason: "Expected sales or purchase direction."
        },
        { sheetName: "Tax", rowNumber: 2, field: "counterparty_name", reason: "Required value is empty." },
        { sheetName: "Tax", rowNumber: 2, field: "supply_amount", reason: "Expected a valid money amount." }
      ])
    )
  })
})
