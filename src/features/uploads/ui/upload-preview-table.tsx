"use client"

import { FileSpreadsheet } from "lucide-react"

import type { PreviewRow, PreviewState } from "./upload-api"
import styles from "./upload-preview-table.module.css"

export function PreviewSummary({ preview }: Readonly<{ preview: PreviewState | null }>) {
  const counts = preview?.counts ?? { totalRows: 0, newRows: 0, duplicateRows: 0, errorRows: 0 }
  return (
    <div className={styles["counts"]} aria-label="Preview counts">
      <CountPill label="Total" value={counts.totalRows} />
      <CountPill label="New" testId="new-row-count" value={counts.newRows} />
      <CountPill label="Duplicate" testId="duplicate-row-count" value={counts.duplicateRows} />
      <CountPill label="Error" testId="error-row-count" value={counts.errorRows} />
    </div>
  )
}

export function PreviewTable(props: Readonly<{ sourceType: PreviewSourceType; rows: readonly PreviewRow[] }>) {
  const columns = previewColumns(props.sourceType)
  if (props.rows.length === 0) {
    return (
      <div className={styles["emptyPreview"]}>
        <FileSpreadsheet aria-hidden="true" size={28} />
        <p>Preview rows will appear here after a workbook passes parsing.</p>
      </div>
    )
  }
  return (
    <div className={styles["tableScroller"]}>
      <table className={styles["previewTable"]}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {props.rows.map((row) => (
            <tr key={`${row.sheetName}-${row.rowNumber}-${row.rowHash}`}>
              {columns.map((column) => (
                <td key={column.key}>{previewCellValue(row, column.key)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function RowErrors({ preview }: Readonly<{ preview: PreviewState | null }>) {
  if (preview === null || preview.rowErrors.length === 0) {
    return null
  }
  return (
    <div className={styles["rowErrors"]} role="alert">
      <strong>Rows needing correction</strong>
      <ul>
        {preview.rowErrors.map((error) => (
          <li key={`${error.sheetName}-${error.rowNumber}-${error.field}`}>
            {error.sheetName} row {error.rowNumber}: {error.field} - {error.reason}
          </li>
        ))}
      </ul>
    </div>
  )
}

function CountPill(props: Readonly<{ label: string; value: number; testId?: string }>) {
  return (
    <span className={styles["countPill"]} data-testid={props.testId}>
      <span>{props.label}</span>
      <strong>{props.value}</strong>
    </span>
  )
}

type PreviewSourceType = PreviewState["sourceType"]

type PreviewColumn = Readonly<{
  key: PreviewColumnKey
  label: string
}>

type PreviewColumnKey =
  | "rowNumber"
  | "status"
  | "writeDate"
  | "issueDate"
  | "invoiceDirection"
  | "counterpartyNameRaw"
  | "itemName"
  | "totalAmount"
  | "transactionAt"
  | "bankName"
  | "accountNumber"
  | "summary"
  | "signedAmount"
  | "balanceAfter"

function previewColumns(sourceType: PreviewSourceType): readonly PreviewColumn[] {
  switch (sourceType) {
    case "tax_invoice":
      return [
        { key: "rowNumber", label: "Row" },
        { key: "status", label: "Status" },
        { key: "writeDate", label: "Write date" },
        { key: "issueDate", label: "Issue date" },
        { key: "invoiceDirection", label: "Direction" },
        { key: "counterpartyNameRaw", label: "Counterparty" },
        { key: "itemName", label: "Item" },
        { key: "totalAmount", label: "Total" }
      ]
    case "bank_transaction":
      return [
        { key: "rowNumber", label: "Row" },
        { key: "status", label: "Status" },
        { key: "transactionAt", label: "Transaction at" },
        { key: "bankName", label: "Bank" },
        { key: "accountNumber", label: "Account" },
        { key: "summary", label: "Summary" },
        { key: "signedAmount", label: "Signed amount" },
        { key: "balanceAfter", label: "Balance" }
      ]
  }
}

function previewCellValue(row: PreviewRow, key: PreviewColumnKey): string | number {
  switch (key) {
    case "rowNumber":
      return row.rowNumber
    case "status":
      return row.status
    case "writeDate":
      return row.sourceType === "tax_invoice" ? row.writeDate : ""
    case "issueDate":
      return row.sourceType === "tax_invoice" ? row.issueDate : ""
    case "invoiceDirection":
      return row.sourceType === "tax_invoice" ? row.invoiceDirection : ""
    case "counterpartyNameRaw":
      return row.sourceType === "tax_invoice" ? row.counterpartyNameRaw : ""
    case "itemName":
      return row.sourceType === "tax_invoice" ? row.itemName : ""
    case "totalAmount":
      return row.sourceType === "tax_invoice" ? row.totalAmount : ""
    case "transactionAt":
      return row.sourceType === "bank_transaction" ? row.transactionAt : ""
    case "bankName":
      return row.sourceType === "bank_transaction" ? row.bankName : ""
    case "accountNumber":
      return row.sourceType === "bank_transaction" ? row.accountNumber : ""
    case "summary":
      return row.sourceType === "bank_transaction" ? row.summary : ""
    case "signedAmount":
      return row.sourceType === "bank_transaction" ? row.signedAmount : ""
    case "balanceAfter":
      return row.sourceType === "bank_transaction" ? (row.balanceAfter ?? "") : ""
  }
}
