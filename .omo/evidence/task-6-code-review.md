# Task 6 Code Review

## Scope

- Reviewed Todo 6 transaction table/API scope only.
- Code files changed in this fixer pass:
  - `tests/e2e/transactions-table.spec.ts`
  - `scripts/qa/seed-transactions-e2e.ts`
- Evidence files added/refreshed under `.omo/evidence/task-6-*`.
- No production transaction UI/source was changed.

## Programming Rules Coverage

- TypeScript reference loaded before edits.
- No `as any`, `@ts-ignore`, or `@ts-expect-error` in the Todo 6 reviewed scope.
- Boundary parsing remains in existing transaction query schemas/routes; this fixer did not broaden API/query behavior.
- E2E test now asserts observable UI behavior instead of implementation state:
  - fixture organization selected,
  - Beta row visible before search,
  - search value retained as `Alpha`,
  - URL includes `search=Alpha`,
  - row count decreases to one,
  - Beta row is absent after filtering.
- Cleanup script now deletes only fixture-owned rows:
  - finds source IDs for `Upload API Transactions E2E`,
  - deletes annotation audit logs and annotations for those source IDs,
  - deletes tax/bank rows only for that fixture organization,
  - deletes only upload batches and organization for that fixture organization.

## Remove-AI-Slops / Overfit Review

- Overfit blocker fixed: the E2E no longer passes by asserting Alpha, which was visible before filtering.
- Destructive cleanup slop fixed: the reset helper no longer uses global `deleteMany()` for all transaction/annotation tables.
- No speculative abstractions or new dependencies were added.
- Existing comments kept only where they describe Given/When/Then test intent.
- No Todo 5 upload UI or Todo 7 tag editing behavior was implemented.

## File Sizes

Source pure LOC from `.omo/evidence/task-6-review-checks.txt`:

| File | Pure LOC | Review |
| --- | ---: | --- |
| `tests/e2e/transactions-table.spec.ts` | 69 | Healthy |
| `scripts/qa/seed-transactions-e2e.ts` | 184 | Healthy |
| `src/features/transactions/transaction-query-service.ts` | 236 | Warning band, pre-existing Todo 6 service size; no new production lines added here |
| `src/features/transactions/transactions-table.tsx` | 176 | Healthy |
| `src/features/transactions/transaction-table-columns.tsx` | 127 | Healthy |
| `src/features/transactions/transaction-table-controls.tsx` | 170 | Healthy |
| `src/features/transactions/transaction-query-schemas.ts` | 40 | Healthy |
| `src/features/transactions/transaction-query-types.ts` | 53 | Healthy |
| `src/features/transactions/transaction-api.ts` | 22 | Healthy |
| `src/app/api/transactions/tax-invoices/route.ts` | 14 | Healthy |
| `src/app/api/transactions/bank-transactions/route.ts` | 14 | Healthy |
| `src/app/transactions/page.tsx` | 54 | Healthy |
| `tests/api/transactions.test.ts` | 96 | Healthy |
| `tests/api/transaction-test-helpers.ts` | 166 | Healthy |

## Escape Hatches

- Command: `rg -n "as any|@ts-ignore|@ts-expect-error" tests/e2e/transactions-table.spec.ts scripts/qa/seed-transactions-e2e.ts src/features/transactions src/app/api/transactions src/app/transactions tests/api/transactions.test.ts tests/api/transaction-test-helpers.ts`
- Observable: no matches; `rg` exit code 1 for no matches.
- Artifact: `.omo/evidence/task-6-review-checks.txt`.

## Skipped Tests

- None skipped.
- Required commands all ran and captured exit code 0:
  - `.omo/evidence/task-6-api-test.txt`
  - `.omo/evidence/task-6-typecheck.txt`
  - `.omo/evidence/task-6-lint.txt`
  - `.omo/evidence/task-6-table.txt`

## Raw Readonly Coverage

- Scenario: Playwright opens `/transactions`, filters fixture tax rows by Alpha, verifies raw cells contain zero editable controls, switches to bank rows, filters Vendor, verifies raw bank cells contain zero editable controls.
- Observable:
  - `.omo/evidence/task-6-raw-readonly.txt` says `tax and bank raw cells contained zero editable controls`.
  - `.omo/evidence/task-6-table-1280.png` shows filtered Alpha state with the search input set and no Beta row.

## TanStack Warning Rationale

- `npm.cmd run lint` exits 0 with one warning at `src/features/transactions/transactions-table.tsx:97:17`.
- Warning: `react-hooks/incompatible-library` for TanStack Table `useReactTable()`.
- Rationale: Todo 6 intentionally uses `@tanstack/react-table` as a headless table library. The warning states React Compiler skips memoization for this hook; ESLint reports 0 errors, and the table instance is consumed locally inside the component rather than passed into memoized child hooks/components.
- Artifact: `.omo/evidence/task-6-lint.txt`.

## Review Result

PASS for the Todo 6 gate-review blockers addressed by this fixer pass.
