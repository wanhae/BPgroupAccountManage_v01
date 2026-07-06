import { mkdirSync } from "node:fs"
import { join } from "node:path"

import ExcelJS from "exceljs"

const INTEGRATED_BANK_SHEET_NAME = "통합 거래내역"

type WorkbookSheet = {
  readonly name: string
  readonly rows: readonly (readonly unknown[])[]
}

async function writeWorkbookFile(outputPath: string, sheets: readonly WorkbookSheet[]): Promise<void> {
  const workbook = new ExcelJS.Workbook()
  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.name)
    for (const row of sheet.rows) {
      worksheet.addRow([...row])
    }
  }
  await workbook.xlsx.writeFile(outputPath)
}

async function writeTaxWorkbook(outputPath: string): Promise<void> {
  await writeWorkbookFile(outputPath, [
    {
      name: "Tax January",
      rows: [
        [
          "작성일자",
          "발급일자",
          "매출/매입 유형",
          "거래처명",
          "거래처 사업자번호",
          "대표 품목",
          "공급가액",
          "세액",
          "합계금액"
        ],
        ["2026-01-01", "2026-01-02", "매출", "Alpha Co", "123-45-67890", "Service A", "1,000", "100", "1,100"]
      ]
    },
    {
      name: "Tax February",
      rows: [
        [
          "write_date",
          "issue_date",
          "invoice_direction",
          "counterparty_name",
          "business_number",
          "item_name",
          "supply_amount",
          "vat_amount",
          "total_amount"
        ],
        ["2026/02/01", "2026/02/02", "purchase", "Beta Co", "999-88-77777", "Materials", 2000, 200, 2200]
      ]
    }
  ])
}

async function writeBankWorkbook(outputPath: string): Promise<void> {
  await writeWorkbookFile(outputPath, [
    {
      name: "Summary",
      rows: [["ignored"], ["not parsed"]]
    },
    {
      name: INTEGRATED_BANK_SHEET_NAME,
      rows: [
        [
          "거래일시",
          "은행명",
          "계좌번호",
          "계좌 별칭",
          "입금액",
          "출금액",
          "거래후잔액",
          "적요",
          "거래유형"
        ],
        ["2026-03-01 10:30:00", "Bank A", "111-222", "Main", "5,000", "", "15,000", "Customer deposit", "입금"],
        ["2026-03-02", "Bank A", "111-222", "Main", "", "2,000", "13,000", "Vendor payout", "출금"]
      ]
    }
  ])
}

async function writeBadBankWorkbook(outputPath: string): Promise<void> {
  await writeWorkbookFile(outputPath, [
    {
      name: "Wrong sheet",
      rows: [["거래일시"], ["2026-03-01"]]
    }
  ])
}

async function main(): Promise<void> {
  const outputDir = process.argv[2] ?? ".omo/evidence"
  mkdirSync(outputDir, { recursive: true })
  await writeTaxWorkbook(join(outputDir, "sample-tax.xlsx"))
  await writeBankWorkbook(join(outputDir, "sample-bank.xlsx"))
  await writeBadBankWorkbook(join(outputDir, "bad-bank-missing-sheet.xlsx"))
  console.log(`wrote sample workbooks to ${outputDir}`)
}

main().catch((error: unknown) => {
  if (error instanceof Error) {
    console.error(error.message)
    process.exitCode = 1
    return
  }
  throw error
})
