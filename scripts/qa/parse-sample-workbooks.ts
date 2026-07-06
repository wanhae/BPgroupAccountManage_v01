import { readFileSync } from "node:fs"

import { parseBankTransactionsWorkbook } from "@/features/uploads/parse-bank-transactions"
import { parseTaxInvoicesWorkbook } from "@/features/uploads/parse-tax-invoices"

const ORGANIZATION_ID = "qa-organization"

function printHashes(label: string, hashes: readonly string[]): void {
  console.log(`${label}.hashes=${hashes.join(",")}`)
}

async function parseTaxAndBank(taxPath: string, bankPath: string): Promise<void> {
  const tax = await parseTaxInvoicesWorkbook(readFileSync(taxPath), { organizationId: ORGANIZATION_ID })
  const bank = await parseBankTransactionsWorkbook(readFileSync(bankPath), { organizationId: ORGANIZATION_ID })

  console.log(`tax.rows=${tax.rows.length}`)
  console.log(`tax.errors=${tax.errors.length}`)
  printHashes(
    "tax",
    tax.rows.map((row) => row.rowHash)
  )
  console.log(`bank.rows=${bank.rows.length}`)
  console.log(`bank.errors=${bank.errors.length}`)
  printHashes(
    "bank",
    bank.rows.map((row) => row.rowHash)
  )
}

async function parseBankOnly(bankPath: string): Promise<void> {
  const bank = await parseBankTransactionsWorkbook(readFileSync(bankPath), { organizationId: ORGANIZATION_ID })

  console.log(`bank.rows=${bank.rows.length}`)
  console.log(`bank.errors=${bank.errors.length}`)
  printHashes(
    "bank",
    bank.rows.map((row) => row.rowHash)
  )
}

async function main(): Promise<void> {
  const firstPath = process.argv[2]
  const secondPath = process.argv[3]

  if (firstPath === undefined) {
    throw new Error("usage: parse-sample-workbooks.ts <tax.xlsx> <bank.xlsx> OR <bank.xlsx>")
  }

  if (secondPath === undefined) {
    await parseBankOnly(firstPath)
    return
  }

  await parseTaxAndBank(firstPath, secondPath)
}

main().catch((error: unknown) => {
  if (error instanceof Error) {
    console.error(error.message)
    process.exitCode = 1
    return
  }
  throw error
})
