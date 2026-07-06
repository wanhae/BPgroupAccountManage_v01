# Task 3 Reverify Gate Review

recommendation: APPROVE

blockers: []

originalIntent: Re-verify Todo 3 only for `.omo/plans/bp-excel-upload-annotations.md`: the pure Excel parser, normalization, validation, and row-hash layer for tax invoice and bank transaction workbooks. This slice should not add upload preview/confirm APIs, UI pages, DB import behavior, annotation editing, dashboards, charts, auth, matching, or later Todo 4+ scope.

desiredOutcome: Todo 3 is complete when tax workbooks read all sheets; bank workbooks read only the exact integrated sheet `통합 거래내역` and fail clearly when absent; all required aliases are supported; row hashes are computed from normalized PRD duplicate fields; invalid rows include row number, field, and reason; parsing remains DB-free; focused tests and QA scripts prove the behavior; previous slop blockers are gone; code-review/manual-QA/doneclaim/adversarial/cleanup/parser evidence artifacts exist and are nonempty.

userOutcomeReview: Confirmed. The parser code and tests satisfy Todo 3 from the user's perspective. `parseTaxInvoicesWorkbook` iterates every workbook sheet, `parseBankTransactionsWorkbook` requires `통합 거래내역`, required tax/bank aliases are implemented, validation errors carry `sheetName`, `rowNumber`, `field`, and `reason`, and parser/QA code has no DB imports or import mutations. Tests cover all-sheet tax parsing, bank integrated-sheet behavior, normalized duplicate row hashes, date/money normalization, missing required columns, missing bank sheet failure, and row-level validation errors. The prior blockers are fixed: `scripts/qa/minimal-xlsx.ts` is absent, workbook fixtures now use SheetJS `xlsx` helpers, `normalizeOptionalMoney` has no source/test/script references, and the code review plus manual QA matrix artifacts are present.

checkedArtifactPaths:
- `.omo/plans/bp-excel-upload-annotations.md`
- `prd.md`
- `src/features/uploads/parse-tax-invoices.ts`
- `src/features/uploads/parse-bank-transactions.ts`
- `src/features/uploads/parse-workbook.ts`
- `src/features/uploads/parse-normalization.ts`
- `src/features/uploads/parse-types.ts`
- `tests/uploads/parsers.test.ts`
- `scripts/qa/make-sample-workbooks.ts`
- `scripts/qa/parse-sample-workbooks.ts`
- `scripts/qa/print-db-summary.ts`
- `.omo/evidence/task-3-code-review.md`
- `.omo/evidence/task-3-manual-qa-matrix.md`
- `.omo/evidence/task-3-doneclaim.txt`
- `.omo/evidence/task-3-adversarial-qa.txt`
- `.omo/evidence/task-3-cleanup.txt`
- `.omo/evidence/task-3-test-parsers.txt`
- `.omo/evidence/task-3-typecheck.txt`
- `.omo/evidence/task-3-lint.txt`
- `.omo/evidence/task-3-make-sample-workbooks.txt`
- `.omo/evidence/task-3-parser-happy.txt`
- `.omo/evidence/task-3-parser-failure.txt`
- `.omo/evidence/task-3-rg-normalizeOptionalMoney.txt`
- `.omo/evidence/task-3-rg-handrolled-xlsx.txt`
- `.omo/evidence/task-3-rg-xlsx-library-helpers.txt`
- `.omo/evidence/task-3-sample-artifacts.txt`
- `.omo/evidence/sample-tax.xlsx`
- `.omo/evidence/sample-bank.xlsx`
- `.omo/evidence/bad-bank-missing-sheet.xlsx`

independentCommandEvidence:
- `npm.cmd run test -- tests/uploads/parsers.test.ts --run`: exit 0; 1 test file passed; 6 tests passed.
- `npm.cmd run typecheck`: exit 0; `tsc --noEmit`.
- `npm.cmd run lint`: exit 0; `eslint .`.
- `npx.cmd tsx scripts/qa/make-sample-workbooks.ts .omo/evidence`: exit 0; sample workbooks written.
- `npx.cmd tsx scripts/qa/parse-sample-workbooks.ts .omo/evidence/sample-tax.xlsx .omo/evidence/sample-bank.xlsx`: exit 0; `tax.rows=2`, `tax.errors=0`, `bank.rows=2`, `bank.errors=0`, hashes printed.
- `npx.cmd tsx scripts/qa/parse-sample-workbooks.ts .omo/evidence/bad-bank-missing-sheet.xlsx`: exit 1 as expected; `missing required worksheet: 통합 거래내역`.
- `rg -n "normalizeOptionalMoney" src tests scripts`: exit 1 as expected; no matches.
- `rg -n "minimalWorkbookBuffer|minimal-xlsx|crc32|local file header|central directory|\[Content_Types\]|xl/worksheets|sharedStrings|worksheet.xml" scripts tests src/features --glob '!src/generated/**'`: exit 1 as expected; no source/test/script matches.
- `rg -n "book_new|aoa_to_sheet|book_append_sheet|writeFile|XLSX\.write" scripts/qa/make-sample-workbooks.ts tests/uploads/parsers.test.ts`: exit 0; SheetJS helper usage found in generator and parser tests.
- `rg -n "prisma|createMany|upsert|insert" src/features/uploads tests/uploads scripts/qa/make-sample-workbooks.ts scripts/qa/parse-sample-workbooks.ts`: exit 1 as expected; parser slice has no DB/import mutation terms.
- `rg -n "@/lib/db|@/generated" src/features/uploads tests/uploads scripts/qa/make-sample-workbooks.ts scripts/qa/parse-sample-workbooks.ts`: exit 1 as expected; parser slice does not import DB/generated Prisma code.
- `rg -n "src/app/api|src/app/uploads|src/app/transactions|previewId|upload-previews|bulk|dashboard|chart|forecast|matching|classification|master-data|master data" src tests scripts --glob '!src/generated/**'`: exit 1 as expected; no Todo 4+ API/UI/scope markers found.

directSlopAndOverfitPass:
- Tests are behavior-focused, not deletion-only or tautological: they exercise parser outputs, errors, hashes, and workbook-sheet behavior.
- No skipped/only parser tests were found with `rg -n "describe\.(skip|only)|it\.(skip|only)|test\.(skip|only)|\.skip\(|\.only\(" tests/uploads/parsers.test.ts`.
- No custom XLSX ZIP/XML/CRC writer remains in source, tests, or QA scripts. A broader repository scan hits only dependency metadata in `package-lock.json`, not hand-written source.
- No unnecessary production extraction or dead helper remains for `normalizeOptionalMoney`.
- `.omo/evidence/task-3-code-review.md` explicitly records programming-rule coverage and remove-ai-slops/overfit/slop coverage; the direct pass above supports that report.

exactEvidenceGaps: []
