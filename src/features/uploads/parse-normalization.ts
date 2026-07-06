import type { CellInput, RowValidationError } from "./parse-types"
import { rowError } from "./parse-types"

export function isBlankRow(row: readonly unknown[]): boolean {
  return row.every((cell) => normalizeText(cell) === "")
}

export function isEmptyCell(value: unknown): boolean {
  return normalizeText(value) === ""
}

export function normalizeRequiredText(input: CellInput, errors: RowValidationError[]): string | undefined {
  const text = normalizeText(input.value)
  if (text === "") {
    errors.push(rowError(input, "Required value is empty."))
    return undefined
  }
  return text
}

export function normalizeOptionalText(value: unknown): string | null {
  const text = normalizeText(value)
  return text === "" ? null : text
}

export function normalizeBusinessNumber(value: unknown): string | null {
  const text = normalizeText(value).replaceAll(/\D/g, "")
  return text === "" ? null : text
}

export function normalizeAccountNumber(input: CellInput, errors: RowValidationError[]): string | undefined {
  const text = normalizeText(input.value).replaceAll(/\D/g, "")
  if (text === "") {
    errors.push(rowError(input, "Required value is empty."))
    return undefined
  }
  return text
}

export function normalizeDate(input: CellInput, errors: RowValidationError[]): string | undefined {
  const parsed = parseDateParts(input.value)
  if (parsed === null) {
    errors.push(rowError(input, "Expected a valid date."))
    return undefined
  }
  return parsed.date
}

export function normalizeDateTime(input: CellInput, errors: RowValidationError[]): string | undefined {
  const parsed = parseDateParts(input.value)
  if (parsed === null) {
    errors.push(rowError(input, "Expected a valid date."))
    return undefined
  }
  return parsed.dateTime
}

export function normalizeMoney(input: CellInput, errors: RowValidationError[]): string | undefined {
  const normalized = parseMoney(input.value)
  if (normalized === null) {
    errors.push(rowError(input, "Expected a valid money amount."))
    return undefined
  }
  return normalized
}

export function normalizeHeader(value: unknown): string {
  return normalizeText(value).replaceAll(/\s+/g, " ").toLowerCase()
}

function normalizeText(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString()
  }
  if (typeof value === "number" || typeof value === "bigint" || typeof value === "boolean") {
    return String(value).trim()
  }
  if (typeof value === "string") {
    return value.trim()
  }
  return ""
}

function parseMoney(value: unknown): string | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? formatDecimal(String(value)) : null
  }

  const text = normalizeText(value)
  if (text === "") {
    return null
  }

  const withoutCommas = text.replaceAll(",", "").replaceAll(/\s/g, "")
  const parenthesized = withoutCommas.match(/^\((\d+(?:\.\d+)?)\)$/)
  const decimalText = parenthesized?.[1] === undefined ? withoutCommas : `-${parenthesized[1]}`
  if (!/^-?\d+(?:\.\d+)?$/.test(decimalText)) {
    return null
  }
  return formatDecimal(decimalText)
}

function formatDecimal(value: string): string {
  const [integerPart, fractionalPart] = value.split(".")
  const normalizedInteger = normalizeIntegerPart(integerPart ?? "0")
  if (fractionalPart === undefined) {
    return normalizedInteger
  }
  const trimmedFraction = fractionalPart.replace(/0+$/, "")
  return trimmedFraction === "" ? normalizedInteger : `${normalizedInteger}.${trimmedFraction}`
}

function normalizeIntegerPart(value: string): string {
  const sign = value.startsWith("-") ? "-" : ""
  const unsigned = sign === "" ? value : value.slice(1)
  const trimmed = unsigned.replace(/^0+(?=\d)/, "")
  return trimmed === "0" ? "0" : `${sign}${trimmed}`
}

type ParsedDateParts = {
  readonly date: string
  readonly dateTime: string
}

function parseDateParts(value: unknown): ParsedDateParts | null {
  if (value instanceof Date) {
    return datePartsFromDate(value)
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return datePartsFromExcelSerial(value)
  }

  const text = normalizeText(value)
  if (text === "") {
    return null
  }

  const match = text.match(
    /^(\d{4})[-/.년\s](\d{1,2})[-/.월\s](\d{1,2})(?:일)?(?:[ tT](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
  )
  if (match === null) {
    return null
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = match[4] === undefined ? 0 : Number(match[4])
  const minute = match[5] === undefined ? 0 : Number(match[5])
  const second = match[6] === undefined ? 0 : Number(match[6])
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second))
  if (!isExactDate(date, { year, month, day, hour, minute, second })) {
    return null
  }
  return datePartsFromDate(date)
}

function datePartsFromExcelSerial(serial: number): ParsedDateParts | null {
  const excelEpoch = Date.UTC(1899, 11, 30)
  const millisecondsPerDay = 86_400_000
  const date = new Date(excelEpoch + serial * millisecondsPerDay)
  return Number.isNaN(date.getTime()) ? null : datePartsFromDate(date)
}

function datePartsFromDate(date: Date): ParsedDateParts | null {
  if (Number.isNaN(date.getTime())) {
    return null
  }
  const dateTime = date.toISOString()
  return {
    date: dateTime.slice(0, 10),
    dateTime
  }
}

type ExactDateParts = {
  readonly year: number
  readonly month: number
  readonly day: number
  readonly hour: number
  readonly minute: number
  readonly second: number
}

function isExactDate(date: Date, parts: ExactDateParts): boolean {
  return (
    date.getUTCFullYear() === parts.year &&
    date.getUTCMonth() === parts.month - 1 &&
    date.getUTCDate() === parts.day &&
    date.getUTCHours() === parts.hour &&
    date.getUTCMinutes() === parts.minute &&
    date.getUTCSeconds() === parts.second
  )
}
