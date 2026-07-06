# Task 3 Manual QA Matrix

Date: 2026-07-03

| Scenario | Invocation | Expected outcome | Observed binary outcome | Artifact |
| --- | --- | --- | --- | --- |
| Parser regression suite | `npm.cmd run test -- tests/uploads/parsers.test.ts --run` | Vitest exits 0; 1 file and 6 parser tests pass. | EXIT_CODE=0; `Test Files 1 passed (1)`, `Tests 6 passed (6)`. | .omo/evidence/task-3-test-parsers.txt |
| Project typecheck | `npm.cmd run typecheck` | TypeScript exits 0. | EXIT_CODE=0; `tsc --noEmit` completed. | .omo/evidence/task-3-typecheck.txt |
| Project lint | `npm.cmd run lint` | ESLint exits 0. | EXIT_CODE=0; `eslint .` completed. | .omo/evidence/task-3-lint.txt |
| Generate QA workbooks | `npx.cmd tsx scripts/qa/make-sample-workbooks.ts .omo/evidence` | Command exits 0 and writes sample-tax.xlsx, sample-bank.xlsx, bad-bank-missing-sheet.xlsx. | EXIT_CODE=0; generated files have nonzero sizes: tax 18182 bytes, bank 17891 bytes, bad-bank 15914 bytes. | .omo/evidence/task-3-make-sample-workbooks.txt; .omo/evidence/task-3-sample-artifacts.txt; .omo/evidence/sample-tax.xlsx; .omo/evidence/sample-bank.xlsx; .omo/evidence/bad-bank-missing-sheet.xlsx |
| Happy parser QA | `npx.cmd tsx scripts/qa/parse-sample-workbooks.ts .omo/evidence/sample-tax.xlsx .omo/evidence/sample-bank.xlsx` | Command exits 0; two tax rows, zero tax errors, two bank rows, zero bank errors, row hashes emitted. | EXIT_CODE=0; tax.rows=2, tax.errors=0, bank.rows=2, bank.errors=0. | .omo/evidence/task-3-parser-happy.txt |
| Failure parser QA | `npx.cmd tsx scripts/qa/parse-sample-workbooks.ts .omo/evidence/bad-bank-missing-sheet.xlsx` | Command exits nonzero; missing integrated-sheet error is printed. | EXIT_CODE=1 captured as expected; message includes `missing required worksheet: 통합 거래내역`. | .omo/evidence/task-3-parser-failure.txt |
| Unused money helper cleanup | `rg -n "normalizeOptionalMoney" src tests scripts` | No matches. | EXIT_CODE=1 from rg, expected for no matches. | .omo/evidence/task-3-rg-normalizeOptionalMoney.txt |
| Hand-rolled XLSX cleanup | `rg -n "minimalWorkbookBuffer|crc32|local file header|central directory" scripts tests src/features` | No matches. | EXIT_CODE=1 from rg, expected for no matches. | .omo/evidence/task-3-rg-handrolled-xlsx.txt |
| XLSX dependency helper usage | `rg -n "book_new|aoa_to_sheet|book_append_sheet|writeFile|XLSX.write" scripts/qa/make-sample-workbooks.ts tests/uploads/parsers.test.ts` | Matches show xlsx library workbook helpers in generator and tests. | EXIT_CODE=0; helper calls found in both files. | .omo/evidence/task-3-rg-xlsx-library-helpers.txt |

## Cleanup
- Deleted scripts/qa/minimal-xlsx.ts; deletion recorded in .omo/evidence/task-3-minimal-xlsx-file.txt.
- Regenerated .omo/evidence/sample-tax.xlsx, .omo/evidence/sample-bank.xlsx, and .omo/evidence/bad-bank-missing-sheet.xlsx with the `xlsx` dependency.
- No temporary files outside .omo/evidence were created.
- No commits were made.
