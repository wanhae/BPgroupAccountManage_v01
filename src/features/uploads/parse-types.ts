export type UploadParserOptions = {
  readonly organizationId: string
}

export type ParsedWorkbookRowBase = {
  readonly sheetName: string
  readonly rowNumber: number
  readonly rowHash: string
}

export type RowValidationError = {
  readonly sheetName: string
  readonly rowNumber: number
  readonly field: string
  readonly reason: string
}

export type ParseWorkbookResult<Row extends ParsedWorkbookRowBase> = {
  readonly rows: readonly Row[]
  readonly errors: readonly RowValidationError[]
}

export type HeaderSpec<Field extends string> = {
  readonly field: Field
  readonly aliases: readonly string[]
}

export type CellInput = {
  readonly value: unknown
  readonly sheetName: string
  readonly rowNumber: number
  readonly field: string
}

export class MissingWorksheetError extends Error {
  readonly name = "MissingWorksheetError"

  constructor(readonly sheetName: string) {
    super(`missing required worksheet: ${sheetName}`)
  }
}

export class MissingRequiredColumnError extends Error {
  readonly name = "MissingRequiredColumnError"

  constructor(
    readonly sheetName: string,
    readonly field: string,
    readonly aliases: readonly string[]
  ) {
    super(`missing required column for ${field} in worksheet ${sheetName}; aliases: ${aliases.join(" | ")}`)
  }
}

export function rowError(input: CellInput, reason: string): RowValidationError {
  return {
    sheetName: input.sheetName,
    rowNumber: input.rowNumber,
    field: input.field,
    reason
  }
}
