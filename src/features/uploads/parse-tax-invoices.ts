import type { HeaderSpec, ParseWorkbookResult, ParsedWorkbookRowBase, RowValidationError } from "./parse-workbook"
import {
  cellAt,
  MissingRequiredColumnError,
  parseUploadParserOptions,
  readWorkbook,
  requireHeaderIndexes,
  rowError,
  rowHash,
  rowsFromSheet
} from "./parse-workbook"
import {
  isBlankRow,
  normalizeBusinessNumber,
  normalizeDate,
  normalizeMoney,
  normalizeRequiredText
} from "./parse-normalization"

type TaxField =
  | "write_date"
  | "issue_date"
  | "invoice_direction"
  | "counterparty_name"
  | "business_number"
  | "item_name"
  | "supply_amount"
  | "vat_amount"
  | "total_amount"

export type ParsedTaxInvoiceRow = ParsedWorkbookRowBase & {
  readonly writeDate: string
  readonly issueDate: string
  readonly invoiceDirection: "sales" | "purchase"
  readonly counterpartyNameRaw: string
  readonly counterpartyBusinessNumber: string | null
  readonly itemName: string
  readonly supplyAmount: string
  readonly vatAmount: string
  readonly totalAmount: string
}

const TAX_HEADER_SPECS: readonly HeaderSpec<TaxField>[] = [
  { field: "write_date", aliases: ["작성일자", "write_date"] },
  { field: "issue_date", aliases: ["발급일자", "issue_date"] },
  { field: "invoice_direction", aliases: ["매출/매입 유형", "매출 매입 유형", "매출매입", "invoice_direction"] },
  { field: "counterparty_name", aliases: ["거래처명", "거래처 상호", "counterparty_name"] },
  { field: "business_number", aliases: ["거래처 사업자번호", "거래처 사업자등록번호", "사업자번호", "business_number"] },
  { field: "item_name", aliases: ["대표 품목", "품목명", "item_name"] },
  { field: "supply_amount", aliases: ["공급가액", "supply_amount"] },
  { field: "vat_amount", aliases: ["세액", "vat_amount"] },
  { field: "total_amount", aliases: ["합계금액", "total_amount"] }
]

const TAX_INTEGRATED_SHEET_NAME = "전체"

export async function parseTaxInvoicesWorkbook(
  workbookBuffer: Buffer,
  options: { readonly organizationId: string }
): Promise<ParseWorkbookResult<ParsedTaxInvoiceRow>> {
  const parsedOptions = parseUploadParserOptions(options)
  const workbook = await readWorkbook(workbookBuffer)
  const rows: ParsedTaxInvoiceRow[] = []
  const errors: RowValidationError[] = []
  const integratedSheet = workbook.getWorksheet(TAX_INTEGRATED_SHEET_NAME)
  const sheets = integratedSheet === undefined ? workbook.worksheets : [integratedSheet]

  for (const sheet of sheets) {
    const sheetName = sheet.name
    const sheetRows = rowsFromSheet(sheet)
    const header = sheetRows[0]
    const columns = requireHeaderIndexes(sheetName, header, TAX_HEADER_SPECS)

    for (const rowEntry of sheetRows.slice(1).entries()) {
      const rowIndex = rowEntry[0]
      const row = rowEntry[1]
      if (isBlankRow(row)) {
        continue
      }
      const normalized = parseTaxInvoiceRow({
        organizationId: parsedOptions.organizationId,
        sheetName,
        rowNumber: rowIndex + 2,
        row,
        columns
      })
      if (normalized.errors.length > 0) {
        errors.push(...normalized.errors)
      } else if (normalized.row !== null) {
        rows.push(normalized.row)
      }
    }
  }

  return { rows, errors }
}

type ParseTaxRowInput = {
  readonly organizationId: string
  readonly sheetName: string
  readonly rowNumber: number
  readonly row: readonly unknown[]
  readonly columns: ReadonlyMap<TaxField, number>
}

type ParsedTaxRowResult = {
  readonly row: ParsedTaxInvoiceRow | null
  readonly errors: readonly RowValidationError[]
}

function parseTaxInvoiceRow(input: ParseTaxRowInput): ParsedTaxRowResult {
  const errors: RowValidationError[] = []
  const writeDate = normalizeDate(cellInput(input, "write_date"), errors)
  const issueDate = normalizeDate(cellInput(input, "issue_date"), errors)
  const invoiceDirection = normalizeInvoiceDirection(cellInput(input, "invoice_direction"), errors)
  const counterpartyNameRaw = normalizeRequiredText(cellInput(input, "counterparty_name"), errors)
  const itemName = normalizeRequiredText(cellInput(input, "item_name"), errors)
  const supplyAmount = normalizeMoney(cellInput(input, "supply_amount"), errors)
  const vatAmount = normalizeMoney(cellInput(input, "vat_amount"), errors)
  const totalAmount = normalizeMoney(cellInput(input, "total_amount"), errors)
  const counterpartyBusinessNumber = normalizeBusinessNumber(valueFor(input, "business_number"))

  if (
    writeDate === undefined ||
    issueDate === undefined ||
    invoiceDirection === undefined ||
    counterpartyNameRaw === undefined ||
    itemName === undefined ||
    supplyAmount === undefined ||
    vatAmount === undefined ||
    totalAmount === undefined
  ) {
    return { row: null, errors }
  }

  return {
    row: {
      sheetName: input.sheetName,
      rowNumber: input.rowNumber,
      writeDate,
      issueDate,
      invoiceDirection,
      counterpartyNameRaw,
      counterpartyBusinessNumber,
      itemName,
      supplyAmount,
      vatAmount,
      totalAmount,
      rowHash: rowHash([
        "tax_invoice",
        input.organizationId,
        writeDate,
        invoiceDirection,
        counterpartyBusinessNumber ?? "",
        itemName,
        supplyAmount,
        vatAmount,
        totalAmount
      ])
    },
    errors
  }
}

function normalizeInvoiceDirection(
  input: Parameters<typeof rowError>[0],
  errors: RowValidationError[]
): "sales" | "purchase" | undefined {
  const value = String(input.value ?? "").trim().toLowerCase()
  if (value === "sales" || value.includes("매출")) {
    return "sales"
  }
  if (value === "purchase" || value.includes("매입")) {
    return "purchase"
  }
  errors.push(rowError(input, "Expected sales or purchase direction."))
  return undefined
}

function cellInput(input: ParseTaxRowInput, field: TaxField): Parameters<typeof rowError>[0] {
  return {
    value: valueFor(input, field),
    sheetName: input.sheetName,
    rowNumber: input.rowNumber,
    field
  }
}

function valueFor(input: ParseTaxRowInput, field: TaxField): unknown {
  const column = input.columns.get(field)
  if (column === undefined) {
    throw new MissingRequiredColumnError(input.sheetName, field, [])
  }
  return cellAt(input.row, column)
}
