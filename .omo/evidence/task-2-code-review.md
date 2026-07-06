# Task 2 Code Review

Scope: Todo 2 Prisma SQLite schema, migration/client setup, seed, DB helper boundaries, focused DB tests, and QA script evidence.

Reviewed files:
- `prisma/schema.prisma`
- `prisma/migrations/20260703040016_init/migration.sql`
- `prisma/seed.ts`
- `prisma.config.ts`
- `src/lib/db/prisma.ts`
- `src/lib/db/organizations.ts`
- `src/lib/db/upload-batches.ts`
- `src/lib/db/tax-invoices.ts`
- `src/lib/db/bank-transactions.ts`
- `src/lib/db/transaction-annotations.ts`
- `tests/db/schema.test.ts`
- `tests/db/raw-readonly.test.ts`
- `scripts/qa/print-db-summary.ts`

## Programming Rule Coverage

- TypeScript reference loaded before editing `tests/db/schema.test.ts`.
- No `as any`, `: any`, `@ts-ignore`, or `@ts-expect-error` introduced.
- New test follows the existing Vitest integration-test pattern and BDD Given/When/Then comments.
- Boundary behavior is tested through real Prisma writes against the configured SQLite database, not mocks.
- Touched test file pure LOC: 90, below the 200 warning and 250 defect thresholds. Full scan: `.omo/evidence/task-2-loc-scan.txt`.
- Post-write self-review:
  - Single responsibility: PASS; `tests/db/schema.test.ts` owns DB schema integration assertions.
  - Boundary purity: PASS; no new untrusted input boundary or parser was added.
  - Variant discrimination: PASS; no tagged union/enum branching was added.
  - Escape hatches: PASS; banned-pattern scan found no matches.
  - Defensive layer: PASS; no redundant null/try/catch guard was added.
  - One-off helpers: PASS; no helper was introduced.
  - Tests: PASS; added direct BankTransaction duplicate `(organizationId,rowHash)` regression.
  - Parameter bloat: PASS; no function signature was changed or added.
  - Redundant verification: PASS; no destructive action/post-query verification pattern was added.
  - Negative naming: PASS; no negative-form names were added.

## Remove-AI-Slops / Overfit Coverage

Explicit scope was the Todo 2 file list above, not branch-wide cleanup. This task was an evidence/coverage blocker fix, so no cleanup rewrite was performed because no real Todo 2 defect was found.

Behavior lock:
- `npm run test -- tests/db/schema.test.ts --run`: PASS, 3 tests. Artifact: `.omo/evidence/task-2-schema-test.txt`.
- `npm run test -- tests/db/raw-readonly.test.ts --run`: PASS, 2 tests. Artifact: `.omo/evidence/task-2-raw-readonly.txt`.
- `npm run typecheck`: PASS. Artifact: `.omo/evidence/task-2-typecheck.txt`.
- `npm run lint`: PASS. Artifact: `.omo/evidence/task-2-lint.txt`.

Deletion ladder:
- Delete entirely: none. The schema, DB helpers, seed, tests, and QA script are required for Todo 2 acceptance.
- Reuse existing code: not applicable for the blocker fix; the added test mirrors the existing TaxInvoice duplicate test shape.
- Platform/stdlib/dependency: Prisma/Vitest remain the established repo tools.
- Simplify in place: no production simplification needed; only missing test coverage and evidence artifacts were added.

Slop category review:
- Obvious comments: PASS. New comments are BDD Given/When/Then markers required by the programming test discipline and match existing tests.
- Over-defensive code: PASS. No redundant validation, catch-all, or null-check layer added.
- Excessive complexity: PASS. No nested conditions, long functions beyond the existing integration-test fixture shape, or variant chains added.
- Needless abstraction: PASS. No helper, wrapper, interface, factory, or dependency introduced.
- Boundary violations: PASS. Raw transaction mutation remains limited to test setup and repository insert helpers; annotation mutation remains in `transaction-annotations.ts`.
- Dead code/debug leftovers: PASS. Banned-pattern scan found no skipped/only tests or debug mutation helpers. Artifact: `.omo/evidence/task-2-banned-pattern-scan.txt`.
- Duplication: ACCEPTED. The bank duplicate test intentionally mirrors the tax invoice duplicate test to lock two separate database constraints; abstraction would reduce clarity for no production benefit.
- Performance equivalences: N/A. No runtime production path was changed.
- Missing tests: FIXED. Added direct BankTransaction duplicate row-hash rejection coverage while preserving TaxInvoice duplicate coverage.
- Oversized modules: PASS. All reviewed source/test files are below 250 pure LOC. Artifact: `.omo/evidence/task-2-loc-scan.txt`.

Overfit / scope-drift checks:
- No parser, upload API, upload UI, bulk tag UI, dashboard, table implementation, or Excel parser scope was added. Artifact: `.omo/evidence/task-2-scope-drift-scan.txt`.
- No production code was changed for a test-only shortcut.
- No source defect was discovered during review.

Final status: PASS for Todo 2 blocker-fix scope.
