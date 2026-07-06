# Task 2 Manual QA Matrix

All commands were run from `D:\vibecoding\BPgroupAccountManage_v01` through `cmd /c` to avoid the local PowerShell `npm.ps1` execution-policy issue. No destructive DB reset was needed or run for this blocker fix.

| Scenario | Exact invocation | Expected outcome | Observed outcome | Artifact | Cleanup |
|---|---|---|---|---|---|
| Schema integration and duplicate guards | `npm run test -- tests/db/schema.test.ts --run` | Seeded organizations test passes; TaxInvoice duplicate `(organizationId,rowHash)` rejection passes; BankTransaction duplicate `(organizationId,rowHash)` rejection passes. | Exit 0; 1 test file passed; 3 tests passed. | `.omo/evidence/task-2-schema-test.txt` | No reset run; test-created local DB rows remain and are visible in DB summary. |
| Raw transaction helper boundary | `npm run test -- tests/db/raw-readonly.test.ts --run` | Raw tax invoice/bank transaction modules expose no update/delete/remove/patch/mutate helpers; annotation update remains in annotation helper. | Exit 0; 1 test file passed; 2 tests passed. | `.omo/evidence/task-2-raw-readonly.txt` | None. |
| TypeScript project typecheck | `npm run typecheck` | TypeScript compiler exits successfully with no errors. | Exit 0; `tsc --noEmit` completed. | `.omo/evidence/task-2-typecheck.txt` | None. |
| Lint | `npm run lint` | ESLint exits successfully with no errors. | Exit 0; `eslint .` completed. | `.omo/evidence/task-2-lint.txt` | None. |
| DB summary after verification | `npx tsx scripts/qa/print-db-summary.ts` | Script prints seeded organizations and raw table counts from the actual SQLite database. | Exit 0; 2 organizations printed; counts after focused tests: `upload_batches=3`, `tax_invoices=2`, `bank_transactions=1`, `transaction_annotations=0`. | `.omo/evidence/task-2-db-summary.txt` | No reset run because blocker verification did not require destructive cleanup. |
| Programming/slop banned-pattern scan | `rg -n "as any|: any|@ts-ignore|@ts-expect-error|\.update\(|\.delete\(|\.deleteMany\(|\.updateMany\(|createMany\(|skip\(|only\(" tests/db/schema.test.ts tests/db/raw-readonly.test.ts src/lib/db prisma scripts/qa` | No matches for banned TS escape hatches, skipped/only tests, or raw mutation helper patterns in Todo 2 scope. | Exit normalized to 0 after `rg` no-match exit; observed `no matches`. | `.omo/evidence/task-2-banned-pattern-scan.txt` | None. |
| Later-todo scope-drift scan | `rg -n "parser|parseExcel|upload route|api/upload|bulk tag|dashboard|react-table|DataTable|dropzone|multer|xlsx\.read|readFile" src tests scripts prisma` | No Todo 3+ parser/upload/UI/dashboard implementation present in Todo 2 scope. | Exit normalized to 0 after `rg` no-match exit; observed `no matches`. | `.omo/evidence/task-2-scope-drift-scan.txt` | None. |
| Pure LOC scan | PowerShell count of nonblank, non-`//` lines for Todo 2 TS files | All reviewed files below 250 pure LOC. | Exit 0; largest reviewed file is `tests/db/schema.test.ts` at 90 pure LOC and `src/lib/db/transaction-annotations.ts` at 91 pure LOC. | `.omo/evidence/task-2-loc-scan.txt` | None. |

Manual QA result: PASS for the Todo 2 blocker-fix scope.
