import { createHash } from "node:crypto"

import ExcelJS from "exceljs"
import type { CellValue, Workbook, Worksheet } from "exceljs"
import { z } from "zod"

import { normalizeHeader } from "./parse-normalization"
import { MissingRequiredColumnError, MissingWorksheetError } from "./parse-types"
import type { HeaderSpec, UploadParserOptions } from "./parse-types"

export type {
  CellInput,
  HeaderSpec,
  ParsedWorkbookRowBase,
  ParseWorkbookResult,
  RowValidationError,
  UploadParserOptions
} from "./parse-types"
export { MissingRequiredColumnError, MissingWorksheetError, rowError } from "./parse-types"

const parserOptionsSchema = z.object({
  organizationId: z.string().trim().min(1)
})

export function parseUploadParserOptions(options: UploadParserOptions): UploadParserOptions {
  return parserOptionsSchema.parse(options)
}

export async function readWorkbook(workbookBuffer: Buffer): Promise<Workbook> {
  const workbook = new ExcelJS.Workbook()
  const excelBuffer = Uint8Array.from(workbookBuffer).buffer
  await workbook.xlsx.load(excelBuffer, {
    ignoreNodes: ["dataValidations", "conditionalFormatting", "hyperlinks"]
  })
  return workbook
}

export function rowsFromSheet(sheet: Worksheet): readonly (readonly unknown[])[] {
  const rows: unknown[][] = []
  sheet.eachRow((row) => {
    const columnCount = Math.max(sheet.columnCount, row.cellCount)
    const values: unknown[] = []
    for (let columnIndex = 1; columnIndex <= columnCount; columnIndex += 1) {
      values.push(normalizeCellValue(row.getCell(columnIndex).value))
    }
    rows.push(values)
  })
  return rows
}

export function requireWorksheet(workbook: Workbook, sheetName: string): Worksheet {
  const sheet = workbook.getWorksheet(sheetName)
  if (sheet === undefined) {
    throw new MissingWorksheetError(sheetName)
  }
  return sheet
}

export function requireHeaderIndexes<Field extends string>(
  sheetName: string,
  headerRow: readonly unknown[] | undefined,
  specs: readonly HeaderSpec<Field>[]
): ReadonlyMap<Field, number> {
  const headers = (headerRow ?? []).map((cell) => normalizeHeader(cell))
  const indexes = new Map<Field, number>()

  for (const spec of specs) {
    const foundIndex = headers.findIndex((header) => spec.aliases.some((alias) => header === normalizeHeader(alias)))
    if (foundIndex < 0) {
      throw new MissingRequiredColumnError(sheetName, spec.field, spec.aliases)
    }
    indexes.set(spec.field, foundIndex)
  }

  return indexes
}

export function cellAt(row: readonly unknown[], index: number): unknown {
  return row[index]
}

export function rowHash(values: readonly string[]): string {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex")
}

function normalizeCellValue(value: CellValue): unknown {
  if (value === null || value === undefined) {
    return ""
  }
  if (value instanceof Date || typeof value !== "object") {
    return value
  }
  if ("result" in value) {
    return normalizeCellValue(value.result)
  }
  if ("text" in value) {
    return value.text
  }
  if ("richText" in value) {
    return value.richText.map((part) => part.text).join("")
  }
  if ("error" in value) {
    return value.error
  }
  return ""
}
