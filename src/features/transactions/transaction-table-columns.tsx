import type { ColumnDef } from "@tanstack/react-table"

import type { BankTransactionRow, TaxInvoiceTransactionRow } from "./transaction-query-types"
import { TagEditor } from "./tag-editor"

export function taxColumns(): ColumnDef<TaxInvoiceTransactionRow, unknown>[] {
  return [
    selectColumn<TaxInvoiceTransactionRow>((row) => `Select row ${row.counterpartyNameRaw}`),
    {
      header: "Raw data",
      columns: [
        sortableColumn("writeDate", "Write date", "Sort by write date", (row) => dateText(row.writeDate)),
        sortableColumn("issueDate", "Issue date", "Sort by issue date", (row) => dateText(row.issueDate)),
        sortableColumn("invoiceDirection", "Direction", "Sort by direction", (row) => row.invoiceDirection),
        sortableColumn("counterpartyNameRaw", "Counterparty", "Sort by counterparty", (row) => row.counterpartyNameRaw),
        textColumn("itemName", "Item", (row) => row.itemName),
        sortableColumn("supplyAmount", "Supply", "Sort by supply amount", (row) => moneyText(row.supplyAmount)),
        textColumn("vatAmount", "VAT", (row) => moneyText(row.vatAmount)),
        sortableColumn("totalAmount", "Total", "Sort by total amount", (row) => moneyText(row.totalAmount))
      ]
    },
    annotationColumns<TaxInvoiceTransactionRow>((row) => row.counterpartyNameRaw)
  ]
}

export function bankColumns(): ColumnDef<BankTransactionRow, unknown>[] {
  return [
    selectColumn<BankTransactionRow>((row) => `Select row ${row.summary}`),
    {
      header: "Raw data",
      columns: [
        sortableColumn("transactionAt", "Transaction at", "Sort by transaction date", (row) => dateTimeText(row.transactionAt)),
        sortableColumn("bankName", "Bank", "Sort by bank", (row) => row.bankName),
        textColumn("accountNumber", "Account", (row) => row.accountNumber),
        textColumn("accountAlias", "Alias", (row) => row.accountAlias ?? ""),
        sortableColumn("depositAmount", "Deposit", "Sort by deposit amount", (row) => moneyText(row.depositAmount)),
        sortableColumn("withdrawalAmount", "Withdrawal", "Sort by withdrawal amount", (row) => moneyText(row.withdrawalAmount)),
        sortableColumn("signedAmount", "Signed", "Sort by signed amount", (row) => moneyText(row.signedAmount)),
        textColumn("balanceAfter", "Balance", (row) => nullableMoneyText(row.balanceAfter)),
        sortableColumn("summary", "Summary", "Sort by summary", (row) => row.summary),
        textColumn("transactionType", "Type", (row) => row.transactionType ?? "")
      ]
    },
    annotationColumns<BankTransactionRow>((row) => row.summary)
  ]
}

function selectColumn<Row>(label: (row: Row) => string): ColumnDef<Row, unknown> {
  return {
    id: "select",
    header: ({ table }) => (
      <input
        aria-label="Select all rows"
        checked={table.getIsAllPageRowsSelected()}
        onChange={table.getToggleAllPageRowsSelectedHandler()}
        type="checkbox"
      />
    ),
    cell: ({ row }) => (
      <input
        aria-label={label(row.original)}
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
        type="checkbox"
      />
    ),
    enableSorting: false
  }
}

function textColumn<Row>(id: string, header: string, value: (row: Row) => string): ColumnDef<Row, unknown> {
  return {
    id,
    header,
    accessorFn: value,
    cell: ({ getValue }) => textValue(getValue()),
    enableSorting: false
  }
}

function sortableColumn<Row>(
  id: string,
  header: string,
  sortLabel: string,
  value: (row: Row) => string
): ColumnDef<Row, unknown> {
  return {
    id,
    header: () => <span aria-label={sortLabel}>{header}</span>,
    accessorFn: value,
    cell: ({ getValue }) => textValue(getValue()),
    enableSorting: true
  }
}

function annotationColumns<
  Row extends {
    readonly id: string
    readonly sourceType: "tax_invoice" | "bank_transaction"
    readonly annotation: {
      readonly tags: readonly string[]
      readonly categoryL1: string | null
      readonly cashflowClass: string | null
      readonly memo: string | null
    }
  }
>(label: (row: Row) => string): ColumnDef<Row, unknown> {
  return {
    id: "annotations",
    header: "Annotations",
    columns: [
      {
        id: "annotation.tags",
        header: "Tags",
        cell: ({ row }) => (
          <TagEditor
            initialTags={row.original.annotation.tags}
            label={label(row.original)}
            sourceId={row.original.id}
            sourceType={row.original.sourceType}
          />
        ),
        enableSorting: false
      },
      textColumn("annotation.categoryL1", "Category", (row) => row.annotation.categoryL1 ?? ""),
      textColumn("annotation.cashflowClass", "Cashflow", (row) => row.annotation.cashflowClass ?? ""),
      textColumn("annotation.memo", "Memo", (row) => row.annotation.memo ?? "")
    ]
  }
}

function textValue(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function dateText(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value))
}

function dateTimeText(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC"
  }).format(new Date(value))
}

function moneyText(value: string): string {
  return new Intl.NumberFormat("ko-KR").format(Number(value))
}

function nullableMoneyText(value: string | null): string {
  return value === null ? "" : moneyText(value)
}
