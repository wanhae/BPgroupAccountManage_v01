# Task 3 Gate Review

recommendation: REJECT

originalIntent: Verify Todo 3 of `.omo/plans/bp-excel-upload-annotations.md`: build the pure Excel parser/normalization/hash layer for tax invoices and bank transactions, with parser tests, sample workbook QA, and evidence artifacts. Todo 3 is not supposed to introduce upload APIs, UI, DB imports/mutations, tags, charts, auth, or later-scope features.

desiredOutcome: A user can rely on the parser slice as complete: tax workbooks read all sheets; bank workbooks read the exact integrated sheet `?듯빀 嫄곕옒?댁뿭` or fail clearly; required header aliases are implemented; row hashes use normalized PRD duplicate fields; invalid rows carry row number, field, and reason; focused tests and QA prove the behavior; typecheck/lint/test pass; evidence includes adversarial and cleanup receipts; final approval has a supported code review and slop/overfit review.

userOutcomeReview: The implemented parser behavior largely matches Todo 3 when inspected and re-run. The current source reads all tax sheets, requires the exact bank sheet, normalizes values before hashing, emits structured row errors, and does not import the DB from `src/features/uploads/**`. The focused parser test, typecheck, lint, happy sample parse, and expected bad-bank failure all pass when run through Windows `.cmd` shims. However, the gate cannot confirm completion because required review support is missing and the direct slop pass found unresolved maintenance issues in the Todo 3 artifacts.

blockers:
- Missing required code review artifact: `.omo/evidence/task-3-code-review.md` does not exist. Therefore there is no explicit report coverage for the programming skill perspective or remove-ai-slops overfit/slop criteria. This is a gate blocker even though direct behavior checks pass.
- Missing manual QA matrix artifact: `.omo/evidence/task-3-manual-qa-matrix.md` does not exist. The happy/failure QA text artifacts exist, but the gate input is missing the matrix artifact expected by the final-review role.
- Unresolved slop: `scripts/qa/minimal-xlsx.ts` hand-rolls XLSX ZIP/XML/CRC generation, and `tests/uploads/parsers.test.ts:9` plus `scripts/qa/make-sample-workbooks.ts:4` depend on it. The project already has `xlsx` installed and the parser itself uses `xlsx`; this is needless custom dependency replacement and maintenance burden in test/QA code.
- Unresolved dead code: `src/features/uploads/parse-normalization.ts:67` exports `normalizeOptionalMoney`, and `rg -n "normalizeOptionalMoney" src tests scripts` finds no references besides its definition.

checkedArtifactPaths:
- `.omo/plans/bp-excel-upload-annotations.md`
- `src/features/uploads/parse-tax-invoices.ts`
- `src/features/uploads/parse-bank-transactions.ts`
- `src/features/uploads/parse-workbook.ts`
- `src/features/uploads/parse-normalization.ts`
- `src/features/uploads/parse-types.ts`
- `tests/uploads/parsers.test.ts`
- `scripts/qa/make-sample-workbooks.ts`
- `scripts/qa/parse-sample-workbooks.ts`
- `scripts/qa/minimal-xlsx.ts`
- `.omo/evidence/task-3-doneclaim.txt`
- `.omo/evidence/task-3-test-parsers.txt`
- `.omo/evidence/task-3-typecheck.txt`
- `.omo/evidence/task-3-lint.txt`
- `.omo/evidence/task-3-parser-happy.txt`
- `.omo/evidence/task-3-parser-failure.txt`
- `.omo/evidence/task-3-adversarial-qa.txt`
- `.omo/evidence/task-3-cleanup.txt`
- `.omo/evidence/sample-tax.xlsx`
- `.omo/evidence/sample-bank.xlsx`
- `.omo/evidence/bad-bank-missing-sheet.xlsx`

independentCommandEvidence:
- `npm.cmd run test -- tests/uploads/parsers.test.ts --run`: exit 0, 1 test file passed, 6 tests passed.
- `npm.cmd run typecheck`: exit 0, `tsc --noEmit`.
- `npm.cmd run lint`: exit 0, `eslint .`.
- `npx.cmd tsx scripts/qa/parse-sample-workbooks.ts .omo/evidence/sample-tax.xlsx .omo/evidence/sample-bank.xlsx`: exit 0, `tax.rows=2`, `tax.errors=0`, `bank.rows=2`, `bank.errors=0`, hashes printed.
- `npx.cmd tsx scripts/qa/parse-sample-workbooks.ts .omo/evidence/bad-bank-missing-sheet.xlsx`: exit 1 as expected, `missing required worksheet: ?듯빀 嫄곕옒?댁뿭`.
- Direct PowerShell `npm`/`npx` invocations failed because `npm.ps1`/`npx.ps1` are blocked by execution policy; this was an environment invocation issue, not a project command failure, and the `.cmd` shims verified the same commands.

satisfiedTodo3Criteria:
- Source exists under `src/features/uploads/**`.
- Tests exist at `tests/uploads/parsers.test.ts`.
- QA scripts and sample workbooks exist and are nonempty.
- Tax parser iterates `workbook.SheetNames`.
- Bank parser requires sheet literal `?듯빀 嫄곕옒?댁뿭` and throws `MissingWorksheetError` when absent.
- Required Todo 3 tax and bank aliases are present in source.
- Tax row hash uses normalized PRD duplicate fields: organization, write date, direction, business number, item, supply, VAT, total.
- Bank row hash uses normalized PRD duplicate fields: organization, account number, transaction time, deposit, withdrawal, balance, summary, transaction type.
- Row validation errors include `sheetName`, `rowNumber`, `field`, and `reason`.
- Parser source under `src/features/uploads/**` has no Prisma/DB import or DB mutation.
- Tests cover all-sheet tax parsing, named bank sheet parsing, duplicate hash stability, date/money normalization, missing column errors, row-level validation errors, and missing bank sheet failure.
- Scope scan found no `src/app/uploads`, upload API, transaction page/API, chart dependency, auth, forecast, classification, master-data, or matching implementation.
- Adversarial classes are recorded in `.omo/evidence/task-3-adversarial-qa.txt`.
- Cleanup receipt exists at `.omo/evidence/task-3-cleanup.txt`.

exactEvidenceGaps:
- `.omo/evidence/task-3-code-review.md`: absent.
- `.omo/evidence/task-3-manual-qa-matrix.md`: absent.
- No artifact reviewed shows explicit programming/remove-ai-slops skill-perspective coverage for Todo 3.
- No cleanup receipt addresses the direct slop findings in `scripts/qa/minimal-xlsx.ts` or `src/features/uploads/parse-normalization.ts:67`.
