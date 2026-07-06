"use client"

import { AlertCircle, CheckCircle2, History, Loader2, RefreshCw, UploadCloud } from "lucide-react"
import type { ChangeEvent, FormEvent } from "react"
import { useCallback, useEffect, useRef, useState } from "react"

import {
  confirmPreview,
  listBatches,
  previewWorkbook,
  uploadSourceTypes,
  type OrganizationOption,
  type PreviewState,
  type UploadBatch,
  type UploadSourceType
} from "./upload-api"
import { BatchHistory } from "./upload-batch-history"
import styles from "./upload-center.module.css"
import { PreviewSummary, PreviewTable, RowErrors } from "./upload-preview-table"

type UploadCenterProps = Readonly<{
  organizations: readonly OrganizationOption[]
}>

type RequestStatus = "idle" | "previewing" | "confirming"

const sourceLabels = {
  tax_invoice: "Tax invoice",
  bank_transaction: "Bank transaction"
} satisfies Record<UploadSourceType, string>

export function UploadCenter({ organizations }: UploadCenterProps) {
  const firstOrganization = organizations[0]?.id ?? ""
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [organizationId, setOrganizationId] = useState(firstOrganization)
  const [sourceType, setSourceType] = useState<UploadSourceType>("tax_invoice")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<PreviewState | null>(null)
  const [batches, setBatches] = useState<readonly UploadBatch[]>([])
  const [status, setStatus] = useState<RequestStatus>("idle")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [importMessage, setImportMessage] = useState<string | null>(null)

  const canPreview = organizationId.length > 0 && selectedFile !== null && status === "idle"
  const canConfirm = preview !== null && preview.counts.newRows > 0 && preview.counts.errorRows === 0 && status === "idle"

  const updateSelectedFile = useCallback((input: HTMLInputElement): void => {
    setSelectedFile(input.files?.item(0) ?? null)
    clearPreviewState()
  }, [])

  useEffect(() => {
    void refreshBatchHistory()
  }, [])

  useEffect(() => {
    const fileInput = fileInputRef.current
    if (fileInput === null) {
      return
    }
    const selectedFileInput = fileInput

    function handleNativeFileInput(): void {
      updateSelectedFile(selectedFileInput)
    }

    selectedFileInput.addEventListener("input", handleNativeFileInput)
    selectedFileInput.addEventListener("change", handleNativeFileInput)
    return () => {
      selectedFileInput.removeEventListener("input", handleNativeFileInput)
      selectedFileInput.removeEventListener("change", handleNativeFileInput)
    }
  }, [updateSelectedFile])

  async function refreshBatchHistory(): Promise<void> {
    try {
      setBatches(await listBatches())
    } catch (error: unknown) {
      setErrorMessage(messageFromError(error))
    }
  }

  function handleSourceChange(event: ChangeEvent<HTMLSelectElement>): void {
    const nextSourceType = event.currentTarget.value
    if (nextSourceType === "tax_invoice" || nextSourceType === "bank_transaction") {
      setSourceType(nextSourceType)
      clearPreviewState()
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    updateSelectedFile(event.currentTarget)
  }

  function handleFileInput(event: FormEvent<HTMLInputElement>): void {
    updateSelectedFile(event.currentTarget)
  }

  async function handlePreview(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!canPreview || selectedFile === null) {
      return
    }
    setStatus("previewing")
    setErrorMessage(null)
    setImportMessage(null)
    try {
      setPreview(await previewWorkbook({ organizationId, sourceType, file: selectedFile }))
    } catch (error: unknown) {
      setPreview(null)
      setErrorMessage(messageFromError(error))
    } finally {
      setStatus("idle")
    }
  }

  async function handleConfirm(): Promise<void> {
    if (!canConfirm || preview === null) {
      return
    }
    setStatus("confirming")
    setErrorMessage(null)
    try {
      const result = await confirmPreview(preview.previewId)
      setImportMessage(`Imported ${result.counts.insertedRows} of ${result.counts.totalRows} rows.`)
      setPreview(null)
      await refreshBatchHistory()
    } catch (error: unknown) {
      setErrorMessage(messageFromError(error))
    } finally {
      setStatus("idle")
    }
  }

  function clearPreviewState(): void {
    setPreview(null)
    setErrorMessage(null)
    setImportMessage(null)
  }

  return (
    <section aria-labelledby="upload-center-title" className={styles["stage"]}>
      <div className={styles["header"]}>
        <div>
          <p className="eyebrow">
            <span aria-hidden="true" className="eyebrow-dot" />
            Local editor workflow
          </p>
          <h1 id="upload-center-title">Upload Center</h1>
        </div>
        <p>Choose an organization, preview Excel rows from the live parser, then import only valid new rows.</p>
      </div>

      <div className={styles["workspace"]}>
        <form className={styles["controls"]} onSubmit={handlePreview}>
          <label className={styles["field"]}>
            <span>Organization</span>
            <select className={styles["select"]} onChange={(event) => setOrganizationId(event.currentTarget.value)} value={organizationId}>
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
            </select>
          </label>

          <label className={styles["field"]}>
            <span>Source type</span>
            <select className={styles["select"]} onChange={handleSourceChange} value={sourceType}>
              {uploadSourceTypes.map((option) => (
                <option key={option} value={option}>
                  {sourceLabels[option]}
                </option>
              ))}
            </select>
          </label>

          <label className={styles["field"]}>
            <span>Excel workbook</span>
            <input
              accept=".xlsx"
              className={styles["fileInput"]}
              onChange={handleFileChange}
              onInput={handleFileInput}
              ref={fileInputRef}
              type="file"
            />
          </label>

          <div className={styles["actions"]}>
            <button className={styles["primaryButton"]} disabled={!canPreview} type="submit">
              {status === "previewing" ? <Loader2 aria-hidden="true" size={18} /> : <UploadCloud aria-hidden="true" size={18} />}
              Preview workbook
            </button>
            <button className={styles["secondaryButton"]} disabled={!canConfirm} onClick={handleConfirm} type="button">
              {status === "confirming" ? <Loader2 aria-hidden="true" size={18} /> : <CheckCircle2 aria-hidden="true" size={18} />}
              Confirm import
            </button>
          </div>
        </form>

        <div className={styles["previewPane"]}>
          {errorMessage !== null ? (
            <div className={styles["alert"]} role="alert">
              <AlertCircle aria-hidden="true" size={20} />
              <span>{errorMessage}</span>
            </div>
          ) : null}
          {importMessage !== null ? <p className={styles["success"]}>{importMessage}</p> : null}
          <PreviewSummary preview={preview} />
          <PreviewTable rows={preview?.rows ?? []} sourceType={preview?.sourceType ?? sourceType} />
          <RowErrors preview={preview} />
        </div>
      </div>

      <section aria-labelledby="batch-history-title" className={styles["history"]} data-testid="batch-history">
        <div className={styles["historyHeader"]}>
          <h2 id="batch-history-title">
            <History aria-hidden="true" size={20} />
            Batch history
          </h2>
          <button className={styles["iconButton"]} onClick={() => void refreshBatchHistory()} type="button">
            <RefreshCw aria-hidden="true" size={18} />
            <span>Refresh</span>
          </button>
        </div>
        <BatchHistory batches={batches} />
      </section>
    </section>
  )
}

function messageFromError(error: unknown): string {
  return error instanceof Error ? error.message : "Upload request failed."
}
