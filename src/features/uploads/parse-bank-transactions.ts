import type { CellInput, HeaderSpec, ParseWorkbookResult, ParsedWorkbookRowBase, RowValidationError } from "./parse-workbook"
import {
  cellAt,
  MissingRequiredColumnError,
  parseUploadParserOptions,
  readWorkbook,
  requireHeaderIndexes,
  requireWorksheet,
  rowHash,
  rowsFromSheet
} from "./parse-workbook"
import {
  isBlankRow,
  isEmptyCell,
  normalizeAccountNumber,
  normalizeDateTime,
  normalizeMoney,
  normalizeOptionalText,
  normalizeRequiredText
} from "./parse-normalization"

type BankField =
  | "transaction_at"
  | "bank_name"
  | "account_number"
  | "account_alias"
  | "deposit_amount"
  | "withdrawal_amount"
  | "balance_after"
  | "summary"
  | "transaction_type"

export type ParsedBankTransactionRow = ParsedWorkbookRowBase & {
  readonly transactionAt: string
  readonly bankName: string
  readonly accountNumber: string
  readonly accountAlias: string | null
  readonly depositAmount: string
  readonly withdrawalAmount: string
  readonly signedAmount: string
  readonly balanceAfter: string | null
  readonly summary: string
  readonly transactionType: string | null
}

const INTEGRATED_BANK_SHEET_NAME = "통합 거래내역"

const BANK_HEADER_SPECS: readonly HeaderSpec<BankField>[] = [
  { field: "transaction_at", aliases: ["거래일시", "transaction_at"] },
  { field: "bank_name", aliases: ["은행명", "은행", "bank_name"] },
  { field: "account_number", aliases: ["계좌번호", "account_number"] },
  { field: "account_alias", aliases: ["계좌 별칭", "계좌명", "account_alias"] },
  { field: "deposit_amount", aliases: ["입금액", "deposit_amount"] },
  { field: "withdrawal_amount", aliases: ["출금액", "withdrawal_amount"] },
  { field: "balance_after", aliases: ["거래후잔액", "balance_after"] },
  { field: "summary", aliases: ["적요", "summary"] },
  { field: "transaction_type", aliases: ["거래유형", "transaction_type"] }
]

export async function parseBankTransactionsWorkbook(
  workbookBuffer: Buffer,
  options: { readonly organizationId: string }
): Promise<ParseWorkbookResult<ParsedBankTransactionRow>> {
  const parsedOptions = parseUploadParserOptions(options)
  const workbook = await readWorkbook(workbookBuffer)
  const sheet = requireWorksheet(workbook, INTEGRATED_BANK_SHEET_NAME)
  const sheetRows = rowsFromSheet(sheet)
  const columns = requireHeaderIndexes(INTEGRATED_BANK_SHEET_NAME, sheetRows[0], BANK_HEADER_SPECS)
  const rows: ParsedBankTransactionRow[] = []
  const errors: RowValidationError[] = []

  for (const rowEntry of sheetRows.slice(1).entries()) {
    const rowIndex = rowEntry[0]
    const row = rowEntry[1]
    if (isBlankRow(row)) {
      continue
    }
    const normalized = parseBankTransactionRow({
      organizationId: parsedOptions.organizationId,
      sheetName: INTEGRATED_BANK_SHEET_NAME,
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

  return { rows, errors }
}

type ParseBankRowInput = {
  readonly organizationId: string
  readonly sheetName: string
  readonly rowNumber: number
  readonly row: readonly unknown[]
  readonly columns: ReadonlyMap<BankField, number>
}

type ParsedBankRowResult = {
  readonly row: ParsedBankTransactionRow | null
  readonly errors: readonly RowValidationError[]
}

function parseBankTransactionRow(input: ParseBankRowInput): ParsedBankRowResult {
  const errors: RowValidationError[] = []
  const transactionAt = normalizeDateTime(cellInput(input, "transaction_at"), errors)
  const bankName = normalizeRequiredText(cellInput(input, "bank_name"), errors)
  const accountNumber = normalizeAccountNumber(cellInput(input, "account_number"), errors)
  const accountAlias = normalizeOptionalText(valueFor(input, "account_alias"))
  const depositAmount = normalizeBankMoney(input, "deposit_amount", errors)
  const withdrawalAmount = normalizeBankMoney(input, "withdrawal_amount", errors)
  const balanceAfter = normalizeBalanceAfter(input, errors)
  const transactionType = normalizeOptionalText(valueFor(input, "transaction_type"))
  const summary = normalizeBankSummary(input, transactionType, errors)

  if (
    transactionAt === undefined ||
    bankName === undefined ||
    accountNumber === undefined ||
    depositAmount === undefined ||
    withdrawalAmount === undefined ||
    balanceAfter === undefined ||
    summary === undefined
  ) {
    return { row: null, errors }
  }

  const signedAmount = subtractMoney(depositAmount, withdrawalAmount)
  return {
    row: {
      sheetName: input.sheetName,
      rowNumber: input.rowNumber,
      transactionAt,
      bankName,
      accountNumber,
      accountAlias,
      depositAmount,
      withdrawalAmount,
      signedAmount,
      balanceAfter,
      summary,
      transactionType,
      rowHash: rowHash([
        "bank_transaction",
        input.organizationId,
        accountNumber,
        transactionAt,
        depositAmount,
        withdrawalAmount,
        balanceAfter ?? "",
        summary,
        transactionType ?? ""
      ])
    },
    errors
  }
}

function normalizeBankMoney(
  input: ParseBankRowInput,
  field: "deposit_amount" | "withdrawal_amount",
  errors: RowValidationError[]
): string | undefined {
  const value = valueFor(input, field)
  if (isEmptyCell(value)) {
    return "0"
  }
  return normalizeMoney(cellInput(input, field), errors)
}

function normalizeBalanceAfter(input: ParseBankRowInput, errors: RowValidationError[]): string | null | undefined {
  const value = valueFor(input, "balance_after")
  if (isEmptyCell(value)) {
    return null
  }
  return normalizeMoney(cellInput(input, "balance_after"), errors)
}

function normalizeBankSummary(
  input: ParseBankRowInput,
  transactionType: string | null,
  errors: RowValidationError[]
): string | undefined {
  const summary = normalizeOptionalText(valueFor(input, "summary"))
  if (summary !== null) {
    return summary
  }
  if (transactionType !== null) {
    return transactionType
  }
  return normalizeRequiredText(cellInput(input, "summary"), errors)
}

function subtractMoney(left: string, right: string): string {
  const result = Number(left) - Number(right)
  if (Number.isInteger(result)) {
    return String(result)
  }
  return String(result).replace(/0+$/, "").replace(/\.$/, "")
}

function cellInput(input: ParseBankRowInput, field: BankField): CellInput {
  return {
    value: valueFor(input, field),
    sheetName: input.sheetName,
    rowNumber: input.rowNumber,
    field
  }
}

function valueFor(input: ParseBankRowInput, field: BankField): unknown {
  const column = input.columns.get(field)
  if (column === undefined) {
    throw new MissingRequiredColumnError(input.sheetName, field, [])
  }
  return cellAt(input.row, column)
}
