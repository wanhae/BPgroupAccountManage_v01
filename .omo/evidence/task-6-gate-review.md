# Task 6 Gate Review

recommendation: REJECT

originalIntent: Independently verify Todo 6 only from `.omo/plans/bp-excel-upload-annotations.md`: transaction table APIs and `/transactions` UI for read-only tax invoice and bank transaction browsing, with search/filter/sorting/pagination, row selection, visually separated annotation columns, reusable query services, meaningful API/E2E evidence, cleanup, and no Todo 5 or Todo 7 scope drift.

desiredOutcome: A user can browse imported tax invoice and bank transaction rows in web tables, switch tabs, search/filter/sort/page the result set, select rows, see raw uploaded fields as non-editable text, and see annotation data visually separated. Approval requires supported artifacts, meaningful tests/QA, cleanup proof, and explicit programming plus remove-ai-slops/overfit review coverage.

userOutcomeReview: The implementation largely exists: `src/app/api/transactions/tax-invoices/route.ts` and `src/app/api/transactions/bank-transactions/route.ts` parse query params with Zod and call reusable service functions in `src/features/transactions/transaction-query-service.ts`; `src/app/transactions/page.tsx` shares that service layer; `src/features/transactions/transactions-table.tsx` uses `@tanstack/react-table` headlessly and renders an HTML table; raw cells are text renderers and only selection/filter controls use inputs; screenshot evidence exists. However, the DoneClaim is not approval-ready because required review artifacts are absent, the E2E evidence does not actually prove UI search/filter behavior and its own screenshot contradicts the claimed filtered state, and the Task 6 E2E cleanup helper can delete all local transaction data from the active SQLite DB.

## blockers

1. Missing required gate review artifacts.
   - Checked with `find . -maxdepth 3 -type f -name '*task-6*' | sort`.
   - Found only `.omo/evidence/task-6-api-test.txt`, `.omo/evidence/task-6-lint.txt`, `.omo/evidence/task-6-notepad.txt`, `.omo/evidence/task-6-raw-readonly.txt`, `.omo/evidence/task-6-red-api.txt`, `.omo/evidence/task-6-table.txt`, `.omo/evidence/task-6-table-1280.png`, and `.omo/evidence/task-6-typecheck.txt`.
   - Missing `.omo/evidence/task-6-code-review.md` or equivalent standalone report with explicit `programming` and `remove-ai-slops` overfit/slop coverage.
   - Missing `.omo/evidence/task-6-manual-qa-matrix.md` or equivalent matrix artifact.
   - The notepad has a post-write summary, but it does not replace the required code review report coverage.

2. E2E evidence is not meaningful for UI search/filter and sorting/pagination.
   - `tests/e2e/transactions-table.spec.ts:26-29` fills `Alpha`, clicks `Apply filters`, and asserts the Alpha cell is visible. That assertion also passes on the unfiltered default table because Alpha is already present.
   - The test never asserts that `Beta Materials` disappeared, that the search input retained `Alpha`, that the URL includes `search=Alpha`, or that row count changed to 1.
   - `.omo/evidence/task-6-table-1280.png` shows the search control empty and both `Beta Materials` and `Alpha <script>alert(1)</script>` rows visible, while the claimed scenario says the table was filtered by Alpha.
   - API tests use one-row result sets for sorting assertions and do not prove page 2/page-size behavior; implementation supports paging, but evidence is weak for the acceptance criterion.

3. Task 6 QA cleanup is destructive against the active app database.
   - `scripts/qa/seed-transactions-e2e.ts:20-26` calls `deleteMany()` on `annotationAuditLog`, `transactionAnnotation`, `bankTransaction`, and `taxInvoice` without scoping to the E2E organization. It scopes only `uploadBatch` and `organization` afterward.
   - `src/lib/db/prisma.ts:4` defaults to `file:./prisma/dev.db`; `playwright.config.ts` only sets `baseURL` and does not force a disposable test database.
   - Running the Task 6 E2E reset can wipe non-fixture imported transaction data from the local app DB. This fails the cleanup/safety expectation and is unresolved slop under the programming/remove-ai-slops pass.

4. Plan artifact remains inconsistent with the DoneClaim.
   - `.omo/plans/bp-excel-upload-annotations.md:136` still shows `- [ ] 6. Build transaction table APIs and UI with raw read-only fields.`
   - Earlier todos 1-4 were marked complete in the plan diff, but Todo 6 was not.

## non_blocking_notes

- `npm.cmd run typecheck` was re-run and exited 0.
- `npm.cmd run lint` was re-run and exited 0 with one warning at `src/features/transactions/transactions-table.tsx:97:17` (`react-hooks/incompatible-library`) for TanStack Table's `useReactTable()`. This is acceptable as a non-blocking warning because Todo 6 explicitly requires TanStack Table and ESLint reports 0 errors.
- `.data/upload-previews` is currently missing, and no local listener was found on ports 3000 or 3001.
- No pre-styled grid dependency was found; `package.json` includes `@tanstack/react-table`, and scans did not find DataGrid/ag-grid imports.
- No Todo 7 tag-editing API/UI was found in the Task 6 production routes/components. Task 6 displays annotation columns read-only, which is within the table-read scope.
- Raw transaction cells are rendered through text column cell functions; the only inputs in the table surface are row-selection checkboxes and filter controls, not raw fields.

## checked artifact paths

- `.omo/plans/bp-excel-upload-annotations.md`
- `.omo/evidence/task-6-notepad.txt`
- `.omo/evidence/task-6-api-test.txt`
- `.omo/evidence/task-6-typecheck.txt`
- `.omo/evidence/task-6-lint.txt`
- `.omo/evidence/task-6-table.txt`
- `.omo/evidence/task-6-table-1280.png`
- `.omo/evidence/task-6-raw-readonly.txt`
- `.omo/evidence/task-6-red-api.txt`
- `src/app/api/transactions/tax-invoices/route.ts`
- `src/app/api/transactions/bank-transactions/route.ts`
- `src/app/transactions/page.tsx`
- `src/features/transactions/transaction-api.ts`
- `src/features/transactions/transaction-query-schemas.ts`
- `src/features/transactions/transaction-query-service.ts`
- `src/features/transactions/transaction-query-types.ts`
- `src/features/transactions/transaction-table-columns.tsx`
- `src/features/transactions/transaction-table-controls.tsx`
- `src/features/transactions/transactions-table.tsx`
- `src/app/globals.css`
- `tests/api/transactions.test.ts`
- `tests/api/transaction-test-helpers.ts`
- `tests/e2e/transactions-table.spec.ts`
- `scripts/qa/seed-transactions-e2e.ts`
- `src/lib/db/prisma.ts`
- `playwright.config.ts`
- `package.json`

## evidence gaps

- No Task 6 code review report with explicit `programming` criteria and direct `remove-ai-slops` overfit/slop coverage.
- No Task 6 manual QA matrix artifact.
- E2E screenshot does not support the claimed filtered state.
- E2E test does not negatively assert filtered-out rows or URL/query state.
- API tests do not prove multi-page pagination or meaningful sort order changes.
- API/E2E tests were not re-run by this verifier because the current test helpers delete transaction tables in the active SQLite DB.

## repro

- `rg -n "Todo 6|TODO 6|Task 6|transaction|Transaction|TanStack|table" .omo/plans/bp-excel-upload-annotations.md`
- `find . -maxdepth 3 -type f -name '*task-6*' | sort`
- `npm.cmd run typecheck` -> exit 0
- `npm.cmd run lint` -> exit 0, 0 errors, 1 warning at `src/features/transactions/transactions-table.tsx:97:17`
- `awk 'BEGIN{count=0} /^[[:space:]]*$/ {next} /^[[:space:]]*(\/\/|#|--)/ {next} {count++} END{print count}' src/features/transactions/transaction-query-service.ts` -> `236`
- `file .omo/evidence/task-6-table-1280.png` -> `PNG image data, 1280 x 1138`
- `test -d .data/upload-previews && echo present || echo missing` -> `missing`
- `netstat -ano | grep -E ':3001|:3000' || true` -> no output

