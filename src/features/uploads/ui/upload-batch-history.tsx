"use client"

import type { UploadBatch, UploadSourceType } from "./upload-api"
import styles from "./upload-batch-history.module.css"

const sourceLabels = {
  tax_invoice: "Tax invoice",
  bank_transaction: "Bank transaction"
} satisfies Record<UploadSourceType, string>

export function BatchHistory({ batches }: Readonly<{ batches: readonly UploadBatch[] }>) {
  if (batches.length === 0) {
    return <p className={styles["emptyHistory"]}>No imports recorded yet.</p>
  }
  return (
    <ol className={styles["batchList"]}>
      {batches.slice(0, 8).map((batch) => (
        <li className={styles["batchItem"]} key={batch.id}>
          <span>
            <strong>{batch.fileName}</strong>
            <small>
              {sourceLabels[batch.sourceType]} - {formatUploadedAt(batch.uploadedAt)}
            </small>
          </span>
          <span className={styles["batchCounts"]}>
            {batch.insertedRows} new / {batch.duplicateRows} duplicate / {batch.errorRows} error
          </span>
        </li>
      ))}
    </ol>
  )
}

function formatUploadedAt(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("ko-KR")
}
