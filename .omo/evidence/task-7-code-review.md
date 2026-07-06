# Todo 7 Code Review

Date: 2026-07-03

## Scope

Reviewed Todo 7 implementation only:

- `src/lib/db/transaction-annotations.ts`
- `src/features/annotations/annotation-tag-api.ts`
- `src/app/api/annotations/tags/route.ts`
- `src/app/api/annotations/tags/bulk/route.ts`
- `src/features/transactions/tag-editor.tsx`
- `src/features/transactions/tag-editor-api.ts`
- `src/features/transactions/transaction-table-columns.tsx`
- `src/features/transactions/transactions-table.tsx`
- `tests/api/annotations.test.ts`
- `tests/e2e/tag-annotations.spec.ts`
- `scripts/qa/print-annotation-audit.ts`

One critical test defect was fixed in `tests/e2e/tag-annotations.spec.ts`: the Korean tag literal had become syntactically invalid on disk. The spec now preserves the same scenario with valid Korean tags `검토` and `분류완료`.

Gate-review blocker fixes were applied in this pass: tag payload schemas now reject unknown non-tag annotation fields, API tests cover single and bulk extra-field rejection with no writes, and `print-annotation-audit.ts` records cleanup counts after deleting only its captured fixture org/source rows.

## Programming Review

- Boundary parsing: PASS. Annotation routes parse request bodies with Zod schemas and pass typed data into the DB service.
- Type strictness: PASS. Scoped grep found no `as any`, `@ts-ignore`, or `@ts-expect-error`.
- Escape hatches: PASS. No skipped/only tests found in scoped Todo 7 files.
- Tagged variants: PASS. `SourceType` handling in `countSourceRows` uses a `switch` over both source variants.
- Tests: PASS. API and E2E coverage exercise observable HTTP/database/browser behavior.
- File sizes: PASS. Pure LOC counts are at or below the 250-LOC ceiling.

## Remove-AI-Slops Review

- Scope decision: explicit Todo 7 scope. The default branch diff includes the whole untracked app, but the user restricted writes to evidence files except critical Todo 7 defects.
- Behavior lock: PASS. Existing and refreshed tests are green before evidence finalization.
- Cleanup changes: PASS. The audit evidence script deletes its own fixture org/source rows after recording raw/audit observables.
- Slop categories checked: comments, dead code, over-defensive handling, duplication, complexity, needless abstraction, boundary violations, hidden cost, missing coverage, oversized modules.
- Result: no safe Todo 7 source cleanup required inside the allowed scope.
- Static/security scan: N/A. No project security scanner is configured.

## File Sizes

| File | Pure LOC |
| --- | ---: |
| `src/lib/db/transaction-annotations.ts` | 205 |
| `src/features/annotations/annotation-tag-api.ts` | 47 |
| `src/app/api/annotations/tags/route.ts` | 17 |
| `src/app/api/annotations/tags/bulk/route.ts` | 17 |
| `src/features/transactions/tag-editor.tsx` | 152 |
| `src/features/transactions/tag-editor-api.ts` | 111 |
| `src/features/transactions/transaction-table-columns.tsx` | 142 |
| `src/features/transactions/transactions-table.tsx` | 179 |
| `tests/api/annotations.test.ts` | 157 |
| `tests/e2e/tag-annotations.spec.ts` | 57 |
| `scripts/qa/print-annotation-audit.ts` | 250 |

## Requirement Checks

- Single tag update API: PASS. `POST /api/annotations/tags`.
- Bulk tag update API: PASS. `POST /api/annotations/tags/bulk`.
- UI tag chips/editor: PASS. Row tag editor supports chips, comma/Enter entry, save, clear, and Korean tags.
- Bulk selected visible source rows: PASS. E2E selects visible bank rows and applies a bulk tag to those IDs under `bank_transaction`.
- Normalized JSON text tags: PASS. `serializeTags` stores trimmed unique JSON text arrays preserving first-seen order.
- Audit logs: PASS. Service records actor, fieldName, beforeValue, afterValue, source identity, and timestamp via `createdAt`.
- Raw rows unchanged: PASS. Audit script snapshots tax and bank raw rows before/after annotation writes.
- Raw fields readonly: PASS. Tag code writes annotation tables only; raw readonly table behavior is covered by Todo 6 and not regressed here.
- Non-tag annotation editing not exposed: PASS. Strict API schemas reject payloads containing non-tag annotation fields such as `categoryL1` or `cashflowClass`; UI edit controls are tag-only. Category/cashflow/memo are displayed as read-only annotation text, not editable controls.

## Validation

- `npm.cmd run test -- tests/api/annotations.test.ts --run`: PASS, 6 tests.
- `npm.cmd run typecheck`: PASS.
- `npm.cmd run lint`: PASS with 0 errors and 1 warning in `transactions-table.tsx` for TanStack Table/React Compiler incompatibility.
- `npx.cmd playwright test tests/e2e/tag-annotations.spec.ts --project=chromium --reporter=line`: PASS, 1 Chromium test.
- `npx.cmd tsx scripts/qa/print-annotation-audit.ts`: PASS, raw snapshots stable, 2 audit logs created, and cleanup receipt reports zero remaining fixture rows/annotations/audits.
- Direct SQLite cleanup probe: PASS, fixture organization count is 0 and captured bank source IDs have 0 remaining annotations/audits.

## Risks

- Lint warning remains: React Compiler skips memoization around TanStack Table `useReactTable`. This is a warning, not an error, and is not specific to Todo 7 behavior.
- The schema contains future annotation fields and the table displays some of them as read-only text. No Todo 7 API or UI editing path exposes non-tag mutation.
