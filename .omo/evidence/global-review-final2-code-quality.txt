CODE QUALITY REVIEW: global-review-final2
========================================

codeQualityStatus: BLOCK
recommendation: REQUEST_CHANGES
reportPath: .omo/evidence/global-review-final2-code-quality.txt

Scope
-----
- Worktree: D:/vibecoding/BPgroupAccountManage_v01
- Prior evidence inspected:
  - .omo/evidence/global-code-quality-rerun-fix-doneclaim.txt
  - .omo/evidence/global-final-lint-fix-doneclaim.txt
- Current git status note: app/config/test files are untracked in this worktree; `git diff --name-status` only reports tracked .omo draft/plan edits. This review treated the current app/config/test files as in scope.

Skill-Perspective Check
-----------------------
- Ran required perspective load:
  - remove-ai-slops SKILL.md loaded completely.
  - programming SKILL.md loaded completely.
  - TypeScript programming reference loaded because this is a TS/Next/Vitest project.
- Result:
  - The lint-ignore fix does not violate either perspective: ignored paths are local evidence/start-work artifacts plus generated/output directories.
  - The diff/state still violates both perspectives because one E2E test keeps global destructive database cleanup against `prisma/dev.db`.

Findings By Severity
--------------------

CRITICAL
- None.

HIGH
- tests/e2e/upload-center.spec.ts:27
  Remaining global destructive cleanup in tests.
  `test.beforeEach` executes raw SQL `DELETE FROM bank_transactions`, `DELETE FROM tax_invoices`, and `DELETE FROM upload_batches` with no fixture scoping. The helper at tests/e2e/upload-center.spec.ts:32 opens `prisma/dev.db` directly, and .env/.env.example/default Prisma config point at `file:./prisma/dev.db`. playwright.config.ts does not set an isolated disposable database. Running this E2E test can delete unrelated local/QA upload data, so the requested "no global destructive cleanup remains in tests" criterion is not met.

MEDIUM
- None.

LOW
- src/features/transactions/transactions-table.tsx:98
  Fresh lint still reports the known `react-hooks/incompatible-library` warning for TanStack Table's `useReactTable`. ESLint exits 0, so this is not a blocker for this review.

Positive Verification
---------------------
- eslint.config.mjs:8 only adds global ignores for:
  - .omo/evidence/**
  - .omo/start-work/**
  - ordinary generated/output directories: .next, coverage, node_modules, playwright-report, src/generated/prisma, test-results
- Product files remain linted: a targeted lint run against src/features/transactions/transactions-table.tsx reports the warning at line 98, proving app source is still in the lint surface.
- The API upload reset helper is now fixture-scoped:
  - tests/api/upload-test-helpers.ts:166 finds organizations by the `Upload API ` prefix.
  - tests/api/upload-test-helpers.ts:175 derives fixture tax/bank row IDs.
  - tests/api/upload-test-helpers.ts:188 deletes annotations only for those source IDs.
  - tests/api/upload-test-helpers.ts:205 deletes raw rows/batches/organizations only by fixture organization IDs.
- The DB safety regression is relevant:
  - tests/api/upload-test-helpers.test.ts:7 creates non-fixture sentinel organization/batch/tax/annotation/audit rows, calls resetUploadApiState, and asserts they remain at lines 79-83.
- Debug journal residue check passed:
  - .debug-journal.md is absent.
  - .git/info/exclude has no debug-journal/.debug-journal entry.
  - Source/test scan found no debugger, console.log/debug, focused tests, or skipped tests under src/tests/prisma after excluding generated code.

Fresh Commands Run
------------------
- `npm.cmd run lint`
  - Exit 0.
  - 0 errors, 1 warning: src/features/transactions/transactions-table.tsx:98 react-hooks/incompatible-library.
- `npm.cmd run typecheck`
  - Exit 0.
  - `tsc --noEmit` passed.
- `npm.cmd run test -- --run`
  - Exit 0.
  - 10 test files passed, 44 tests passed.
- `npm.cmd run build`
  - Exit 0.
  - Next.js production build completed successfully.
- `node scripts/qa/check-design-tokens.mjs`
  - Exit 0.
  - Design token check passed.
- `npm.cmd run lint -- src/features/transactions/transactions-table.tsx`
  - Exit 0.
  - Confirmed product source is not ignored by ESLint.
- `rg -n "deleteMany\\(\\)" tests src scripts prisma`
  - No exact unscoped Prisma `deleteMany()` calls found.
- `rg -n "deleteMany|DELETE FROM|DROP TABLE|TRUNCATE|rmSync|unlinkSync|rmdirSync|remove\\(" tests src scripts prisma --glob '!prisma/dev.db'`
  - Found the blocking raw SQL cleanup in tests/e2e/upload-center.spec.ts:29.
- `rg -n "debugger|console\\.log|console\\.debug|describe\\.only|it\\.only|test\\.only|describe\\.skip|it\\.skip|test\\.skip|\\.only\\(|\\.skip\\(" src tests prisma --glob '!src/generated/**'`
  - No matches.
- `test -e .debug-journal.md`
  - File absent.
- `rg -n "debug-journal|\\.debug-journal" .git/info/exclude`
  - No matches.

Blockers
--------
- Replace tests/e2e/upload-center.spec.ts:27-29 with fixture-scoped cleanup, or run Playwright against a disposable isolated database instead of `prisma/dev.db`. Then rerun lint, typecheck, tests, build, design-token check, and the destructive-cleanup scan.

Final Status
------------
FAIL. Executable gates are green, but the remaining HIGH finding blocks approval.
