# Task 6 Manual QA Matrix

| Scenario | Invocation | Expected | Observed | Artifact | Cleanup |
| --- | --- | --- | --- | --- | --- |
| API transaction list coverage | `npm.cmd run test -- tests/api/transactions.test.ts --run` | Tax and bank transaction APIs return paged rows, search results, raw fields, annotations, and reject malformed query params | Exit code 0; 1 file passed; 3 tests passed | `.omo/evidence/task-6-api-test.txt` | API test helper resets its own Upload API fixture state |
| TypeScript strict gate | `npm.cmd run typecheck` | `tsc --noEmit` exits 0 | Exit code 0 | `.omo/evidence/task-6-typecheck.txt` | Not applicable |
| Lint gate | `npm.cmd run lint` | ESLint exits 0; known TanStack warning acceptable | Exit code 0; 0 errors; 1 `react-hooks/incompatible-library` warning for `useReactTable()` | `.omo/evidence/task-6-lint.txt` | Not applicable |
| E2E filtered tax table | `npx.cmd playwright test tests/e2e/transactions-table.spec.ts --project=chromium --reporter=line` | Browser selects fixture organization, proves two tax rows before search, applies `Alpha`, row count drops to 1, Beta is absent, raw cells are text-only, screenshot captures filtered value | Exit code 0; 1 passed; screenshot shows `Alpha` search value, `1 rows available`, and no Beta row | `.omo/evidence/task-6-table.txt`, `.omo/evidence/task-6-table-1280.png`, `.omo/evidence/task-6-raw-readonly.txt` | `test.afterEach` calls `npx.cmd tsx scripts/qa/seed-transactions-e2e.ts reset` |
| E2E filtered bank table | Same Playwright invocation | Browser switches to Bank transactions, applies `Vendor`, sees Vendor payout row, pagination remains `Page 1 of 1`, raw bank cells are text-only | Exit code 0; raw-readonly artifact says tax and bank raw cells contained zero editable controls | `.omo/evidence/task-6-table.txt`, `.omo/evidence/task-6-raw-readonly.txt` | `test.afterEach` calls scoped reset |
| Scoped fixture cleanup | `npx.cmd tsx scripts/qa/seed-transactions-e2e.ts reset; npx.cmd tsx -e fixture count query` | Reset removes only Task 6 fixture organization/transaction rows and leaves no fixture residue | Exit code 0; query output `{"orgs":0,"tax":0,"bank":0}` | `.omo/evidence/task-6-cleanup.txt` | Cleanup command is the scenario |
| Static review checks | Pure LOC count plus `rg -n "as any|@ts-ignore|@ts-expect-error" ...` | Changed/reviewed files stay under 250 pure LOC except pre-existing warning-band service; no banned escape hatches | Exit code 0 for wrapper; escape-hatch scan had no matches | `.omo/evidence/task-6-review-checks.txt`, `.omo/evidence/task-6-code-review.md` | Not applicable |

## Notes

- Dev server used for E2E: `npm.cmd run dev -- --hostname 127.0.0.1 --port 3000`.
- Dev server logs: `.omo/evidence/task-6-next-dev.stdout.txt`, `.omo/evidence/task-6-next-dev.stderr.txt`.
- Plan checkbox for Todo 6 remains parent responsibility per task instructions.
