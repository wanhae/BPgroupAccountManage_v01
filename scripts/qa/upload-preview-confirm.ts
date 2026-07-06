import { readFile } from "node:fs/promises"
import { basename } from "node:path"

import { z } from "zod"

import { prisma } from "@/lib/db/prisma"

const sourceTypeSchema = z.enum(["tax_invoice", "bank_transaction"])
const cliOptionsSchema = z.object({
  baseUrl: z.string().url(),
  source: sourceTypeSchema,
  file: z.string().min(1)
})
const previewResponseSchema = z.object({
  previewId: z.string().min(1),
  counts: z.object({
    totalRows: z.number().int().min(0),
    newRows: z.number().int().min(0),
    duplicateRows: z.number().int().min(0),
    errorRows: z.number().int().min(0)
  })
})
const confirmResponseSchema = z.object({
  batchId: z.string().min(1),
  counts: z.object({
    totalRows: z.number().int().min(0),
    insertedRows: z.number().int().min(0),
    duplicateRows: z.number().int().min(0),
    errorRows: z.number().int().min(0)
  })
})

type CliOptions = z.infer<typeof cliOptionsSchema>

type HttpJson<T> = {
  readonly status: number
  readonly body: T
}

function parseCliArgs(args: readonly string[]): CliOptions {
  return cliOptionsSchema.parse({
    baseUrl: valueAfter(args, "--base-url"),
    source: valueAfter(args, "--source"),
    file: valueAfter(args, "--file")
  })
}

function valueAfter(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name)
  if (index < 0) {
    return undefined
  }
  return args[index + 1]
}

async function organizationId(): Promise<string> {
  const existing = await prisma.organization.findFirst({
    orderBy: { name: "asc" },
    select: { id: true }
  })
  if (existing !== null) {
    return existing.id
  }
  const created = await prisma.organization.create({
    data: {
      name: "Upload QA Organization",
      isConsolidationEntity: true
    },
    select: { id: true }
  })
  return created.id
}

async function postPreview(options: CliOptions, selectedOrganizationId: string): Promise<HttpJson<z.infer<typeof previewResponseSchema>>> {
  const fileBuffer = await readFile(options.file)
  const formData = new FormData()
  formData.set("organizationId", selectedOrganizationId)
  formData.set("sourceType", options.source)
  formData.set("file", new File([new Uint8Array(fileBuffer)], basename(options.file)))

  const response = await fetch(endpoint(options.baseUrl, "/api/uploads/preview"), {
    method: "POST",
    body: formData
  })
  const body: unknown = await response.json()
  return {
    status: response.status,
    body: previewResponseSchema.parse(body)
  }
}

async function postConfirm(baseUrl: string, previewId: string): Promise<HttpJson<z.infer<typeof confirmResponseSchema>>> {
  const response = await fetch(endpoint(baseUrl, "/api/uploads/confirm"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ previewId })
  })
  const body: unknown = await response.json()
  return {
    status: response.status,
    body: confirmResponseSchema.parse(body)
  }
}

function endpoint(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, "")}${path}`
}

function assertQaResult(
  preview: HttpJson<z.infer<typeof previewResponseSchema>>,
  confirm: HttpJson<z.infer<typeof confirmResponseSchema>>
): void {
  if (preview.status !== 200) {
    throw new Error(`preview failed with HTTP ${preview.status}`)
  }
  if (confirm.status !== 200) {
    throw new Error(`confirm failed with HTTP ${confirm.status}`)
  }
  if (preview.body.counts.duplicateRows > 0 && confirm.body.counts.insertedRows !== 0) {
    throw new Error("duplicate preview must confirm with insertedRows=0")
  }
}

function printResult(
  preview: HttpJson<z.infer<typeof previewResponseSchema>>,
  confirm: HttpJson<z.infer<typeof confirmResponseSchema>>
): void {
  console.log(`previewStatus=${preview.status}`)
  console.log(`confirmStatus=${confirm.status}`)
  console.log(
    `previewCounts totalRows=${preview.body.counts.totalRows} newRows=${preview.body.counts.newRows} duplicateRows=${preview.body.counts.duplicateRows} errorRows=${preview.body.counts.errorRows}`
  )
  console.log(
    `confirmCounts totalRows=${confirm.body.counts.totalRows} insertedRows=${confirm.body.counts.insertedRows} duplicateRows=${confirm.body.counts.duplicateRows} errorRows=${confirm.body.counts.errorRows}`
  )
  console.log(`importedRows=${confirm.body.counts.insertedRows}`)
  console.log(`batchId=${confirm.body.batchId}`)
}

async function main(): Promise<void> {
  const options = parseCliArgs(process.argv.slice(2))
  const selectedOrganizationId = await organizationId()
  const preview = await postPreview(options, selectedOrganizationId)
  const confirm = await postConfirm(options.baseUrl, preview.body.previewId)
  assertQaResult(preview, confirm)
  printResult(preview, confirm)
}

main()
  .catch((error: unknown) => {
    if (error instanceof Error) {
      console.error(error.message)
      process.exitCode = 1
      return
    }
    console.error("Unknown QA failure.")
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
