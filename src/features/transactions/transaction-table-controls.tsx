"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import type { Organization } from "@/generated/prisma/client/client"
import type { BankTransactionQuery, TaxInvoiceQuery } from "./transaction-query-schemas"

type SourceType = "tax_invoice" | "bank_transaction"

export function SourceTabs(props: { readonly source: SourceType }) {
  const searchParams = useSearchParams()
  const tabHref = (source: SourceType) => withParams(searchParams, { source, page: "1" })
  return (
    <nav aria-label="Transaction source" className="source-tabs" role="tablist">
      <Link
        aria-selected={props.source === "tax_invoice"}
        className="source-tab"
        href={`/transactions${tabHref("tax_invoice")}`}
        role="tab"
      >
        Tax invoices
      </Link>
      <Link
        aria-selected={props.source === "bank_transaction"}
        className="source-tab"
        href={`/transactions${tabHref("bank_transaction")}`}
        role="tab"
      >
        Bank transactions
      </Link>
    </nav>
  )
}

export function TransactionFilters(props: {
  readonly source: SourceType
  readonly query: TaxInvoiceQuery | BankTransactionQuery
  readonly organizations: readonly Organization[]
}) {
  return (
    <form action="/transactions" className="transaction-controls">
      <input name="source" type="hidden" value={props.source} />
      <input name="page" type="hidden" value="1" />
      <input name="pageSize" type="hidden" value={props.query.pageSize} />
      <input name="sortBy" type="hidden" value={props.query.sortBy} />
      <input name="sortDir" type="hidden" value={props.query.sortDir} />
      <label>
        <span>Search</span>
        <input
          aria-label="Search transactions"
          defaultValue={props.query.search ?? ""}
          name="search"
          placeholder={props.source === "tax_invoice" ? "Counterparty, item, business number" : "Summary, bank, account"}
          type="search"
        />
      </label>
      <label>
        <span>Organization</span>
        <select defaultValue={props.query.organizationId ?? ""} name="organizationId">
          <option value="">All organizations</option>
          {props.organizations.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
      </label>
      <SourceFilter source={props.source} query={props.query} />
      <button className="primary-pill" type="submit">
        Apply filters
      </button>
      <Link className="secondary-pill" href={`/transactions?source=${props.source}`}>
        Reset
      </Link>
    </form>
  )
}

export function TableStatus(props: {
  readonly page: number
  readonly pageCount: number
  readonly selectedCount: number
}) {
  return (
    <div className="table-status">
      <span>
        Page {props.page} of {props.pageCount}
      </span>
      <span>{props.selectedCount} selected</span>
    </div>
  )
}

export function PaginationControls(props: {
  readonly page: number
  readonly pageCount: number
  readonly pageSize: number
}) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const goToPage = (page: number) => {
    router.push(`${pathname}${withParams(searchParams, { page: String(page) })}`)
  }
  return (
    <div className="pagination-controls">
      <button disabled={props.page <= 1} onClick={() => goToPage(props.page - 1)} type="button">
        <ChevronLeft aria-hidden="true" size={18} />
        Previous
      </button>
      <select
        aria-label="Rows per page"
        value={props.pageSize}
        onChange={(event) => {
          router.push(`${pathname}${withParams(searchParams, { page: "1", pageSize: event.target.value })}`)
        }}
      >
        <option value="10">10 rows</option>
        <option value="20">20 rows</option>
        <option value="50">50 rows</option>
      </select>
      <button disabled={props.page >= props.pageCount} onClick={() => goToPage(props.page + 1)} type="button">
        Next
        <ChevronRight aria-hidden="true" size={18} />
      </button>
    </div>
  )
}

export function updateSortUrl(
  pathname: string,
  searchParams: ReturnType<typeof useSearchParams>,
  columnId: string,
  query: TaxInvoiceQuery | BankTransactionQuery
): string {
  const currentSort = query.sortBy === columnId ? query.sortDir : "none"
  const nextSortDir = currentSort === "asc" ? "desc" : "asc"
  return `${pathname}${withParams(searchParams, { sortBy: columnId, sortDir: nextSortDir, page: "1" })}`
}

function SourceFilter(props: {
  readonly source: SourceType
  readonly query: TaxInvoiceQuery | BankTransactionQuery
}) {
  if (props.source === "tax_invoice" && "invoiceDirection" in props.query) {
    return (
      <label>
        <span>Direction</span>
        <select defaultValue={props.query.invoiceDirection ?? ""} name="invoiceDirection">
          <option value="">All directions</option>
          <option value="sales">Sales</option>
          <option value="purchase">Purchase</option>
        </select>
      </label>
    )
  }
  if ("amountKind" in props.query) {
    return (
      <label>
        <span>Amount type</span>
        <select defaultValue={props.query.amountKind} name="amountKind">
          <option value="all">All amounts</option>
          <option value="deposit">Deposits</option>
          <option value="withdrawal">Withdrawals</option>
        </select>
      </label>
    )
  }
  return null
}

function withParams(searchParams: ReturnType<typeof useSearchParams>, updates: Record<string, string>): string {
  const params = new URLSearchParams(searchParams.toString())
  for (const [key, value] of Object.entries(updates)) {
    params.set(key, value)
  }
  return `?${params.toString()}`
}
