"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState
} from "@tanstack/react-table"

import type { Organization } from "@/generated/prisma/client/client"
import { bankColumns, taxColumns } from "./transaction-table-columns"
import {
  PaginationControls,
  SourceTabs,
  TableStatus,
  TransactionFilters,
  updateSortUrl
} from "./transaction-table-controls"
import type { BankTransactionQuery, TaxInvoiceQuery } from "./transaction-query-schemas"
import { BulkTagEditor } from "./tag-editor"
import type {
  BankTransactionRow,
  PagedTransactionRows,
  TaxInvoiceTransactionRow
} from "./transaction-query-types"

type TransactionsTableProps =
  | {
      readonly source: "tax_invoice"
      readonly query: TaxInvoiceQuery
      readonly data: PagedTransactionRows<TaxInvoiceTransactionRow>
      readonly organizations: readonly Organization[]
    }
  | {
      readonly source: "bank_transaction"
      readonly query: BankTransactionQuery
      readonly data: PagedTransactionRows<BankTransactionRow>
      readonly organizations: readonly Organization[]
    }

type SourceType = TransactionsTableProps["source"]

export function TransactionsTable(props: TransactionsTableProps) {
  return (
    <main className="shell-main transactions-main">
      <section aria-labelledby="transactions-title" className="transactions-shell">
        <div className="transactions-heading">
          <div>
            <div className="eyebrow">
              <span aria-hidden="true" className="eyebrow-dot" />
              <span>Actual data</span>
            </div>
            <h1 id="transactions-title">Transactions</h1>
          </div>
          <p>{props.data.totalRows} rows available from imported Excel data.</p>
        </div>
        {props.source === "tax_invoice" ? (
          <TransactionTableSurface
            columns={taxColumns()}
            data={props.data}
            organizations={props.organizations}
            query={props.query}
            source={props.source}
          />
        ) : (
          <TransactionTableSurface
            columns={bankColumns()}
            data={props.data}
            organizations={props.organizations}
            query={props.query}
            source={props.source}
          />
        )}
      </section>
    </main>
  )
}

function TransactionTableSurface<Row extends { readonly id: string }>(props: {
  readonly source: SourceType
  readonly query: TaxInvoiceQuery | BankTransactionQuery
  readonly data: PagedTransactionRows<Row>
  readonly columns: ColumnDef<Row, unknown>[]
  readonly organizations: readonly Organization[]
}) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const sorting = useMemo<SortingState>(
    () => [{ id: props.query.sortBy, desc: props.query.sortDir === "desc" }],
    [props.query.sortBy, props.query.sortDir]
  )
  const table = useReactTable({
    data: [...props.data.rows],
    columns: props.columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
    manualPagination: true,
    manualSorting: true,
    onRowSelectionChange: setRowSelection,
    rowCount: props.data.totalRows,
    state: { rowSelection, sorting }
  })
  const selectedCount = table.getSelectedRowModel().rows.length
  const selectedIds = table.getSelectedRowModel().rows.map((row) => row.original.id)
  const updateSort = (columnId: string) => {
    router.push(updateSortUrl(pathname, searchParams, columnId, props.query))
  }

  return (
    <>
        <SourceTabs source={props.source} />
        <TransactionFilters organizations={props.organizations} query={props.query} source={props.source} />
        <TableStatus page={props.data.page} pageCount={props.data.pageCount} selectedCount={selectedCount} />
        <BulkTagEditor selectedIds={selectedIds} sourceType={props.source} />
        <div className="transaction-table-wrap">
          <table className="transaction-table">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th colSpan={header.colSpan} key={header.id}>
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          className="table-sort-button"
                          onClick={() => {
                            updateSort(header.column.id)
                          }}
                          type="button"
                        >
                          <span>{flexRender(header.column.columnDef.header, header.getContext())}</span>
                          <span>{sortIndicator(header.column.getIsSorted())}</span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr data-selected={row.getIsSelected()} key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td data-annotation-cell={isAnnotationColumn(cell.column.id)} data-raw-cell={isRawColumn(cell.column.id)} key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td className="empty-table-cell" colSpan={table.getAllLeafColumns().length}>
                    No transactions match the current filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <PaginationControls page={props.data.page} pageCount={props.data.pageCount} pageSize={props.query.pageSize} />
    </>
  )
}

function sortIndicator(sorted: false | "asc" | "desc"): string {
  switch (sorted) {
    case "asc":
      return "Asc"
    case "desc":
      return "Desc"
    case false:
      return ""
  }
}

function isAnnotationColumn(columnId: string): boolean {
  return columnId.startsWith("annotation.")
}

function isRawColumn(columnId: string): boolean {
  return columnId !== "select" && !isAnnotationColumn(columnId)
}
