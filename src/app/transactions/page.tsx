import { z } from "zod"

import { TransactionsTable } from "@/features/transactions/transactions-table"
import {
  bankTransactionQuerySchema,
  taxInvoiceQuerySchema
} from "@/features/transactions/transaction-query-schemas"
import { listBankTransactionRows, listTaxInvoiceTransactions } from "@/features/transactions/transaction-query-service"
import { listOrganizations } from "@/lib/db/organizations"

type TransactionsPageProps = {
  readonly searchParams: Promise<Record<string, string | readonly string[] | undefined>>
}

const transactionSourceSchema = z.enum(["tax_invoice", "bank_transaction"])

export default async function TransactionsPage({ searchParams }: TransactionsPageProps) {
  const rawParams = firstSearchValues(await searchParams)
  const sourceResult = transactionSourceSchema.safeParse(rawParams["source"])
  const source = sourceResult.success ? sourceResult.data : "tax_invoice"
  const organizations = await listOrganizations()

  switch (source) {
    case "tax_invoice": {
      const query = taxQuery(rawParams)
      const data = await listTaxInvoiceTransactions(query)
      return <TransactionsTable data={data} organizations={organizations} query={query} source="tax_invoice" />
    }
    case "bank_transaction": {
      const query = bankQuery(rawParams)
      const data = await listBankTransactionRows(query)
      return <TransactionsTable data={data} organizations={organizations} query={query} source="bank_transaction" />
    }
  }
}

function firstSearchValues(
  searchParams: Record<string, string | readonly string[] | undefined>
): Record<string, string> {
  const values: Record<string, string> = {}
  for (const [key, value] of Object.entries(searchParams)) {
    if (typeof value === "string") {
      values[key] = value
    } else if (value !== undefined) {
      const [first] = value
      if (first !== undefined) {
        values[key] = first
      }
    }
  }
  return values
}

function taxQuery(rawParams: Record<string, string>) {
  const parsed = taxInvoiceQuerySchema.safeParse(rawParams)
  return parsed.success ? parsed.data : taxInvoiceQuerySchema.parse({})
}

function bankQuery(rawParams: Record<string, string>) {
  const parsed = bankTransactionQuerySchema.safeParse(rawParams)
  return parsed.success ? parsed.data : bankTransactionQuerySchema.parse({})
}
