GLOBAL REVIEW RERUN - CODE QUALITY
===================================

codeQualityStatus: BLOCK
recommendation: REQUEST_CHANGES
reportPath: .omo/evidence/global-review-rerun-code-quality.txt
blockers:
- HIGH: tests/api/upload-test-helpers.ts globally deletes shared raw/upload/annotation tables while tests use the default local dev database.

Scope Reviewed
--------------
- Worktree: D:/vibecoding/BPgroupAccountManage_v01
- Git state: branch main. The app implementation is mostly untracked; git diff only shows .omo/plans/bp-excel-upload-annotations.md. I treated authored untracked app/test/script files as review scope.
- No notepad path or trusted evidence bundle was provided. Prior evidence under .omo/evidence was not used as proof unless independently rechecked.
- Reviewed the requested post-fix areas: ExcelJS migration, async parser/test updates, previewId schema/path safety, DB URL absolutization, full-flow cleanup, Korean header fixes, raw mutation boundaries, generated false positives, skipped tests, escape hatches, and debug artifacts.

Skill Perspective Check
-----------------------
- remove-ai-slops: loaded C:/Users/user/.codex/plugins/cache/sisyphuslabs/omo/4.15.1/skills/remove-ai-slops/SKILL.md and applied its overfit/slop criteria.
- programming: loaded C:/Users/user/.codex/plugins/cache/sisyphuslabs/omo/4.15.1/skills/programming/SKILL.md plus TypeScript README, type-patterns, data-modeling, and error-handling references.
- Result: production parser/schema/storage changes did not show deletion-only tests, tautological tests, implementation-constant-only tests, unnecessary production parsing/normalization, invalid async API use, `as any`, or ts-ignore in authored code. The global DB cleanup helper violates the slop/programming perspectives because it is overbroad destructive test setup against the default app database and creates false confidence by erasing unrelated state.

Executable Gates
----------------
- PASS: `npm.cmd run lint`
  - Exit 0.
  - Warning remains: React Compiler skips TanStack Table `useReactTable()` at src/features/transactions/transactions-table.tsx:98 (`react-hooks/incompatible-library`).
- PASS: `npm.cmd run typecheck`
  - Exit 0.
- PASS: `npm.cmd run test -- --run`
  - Exit 0. 9 test files passed, 43 tests passed.
- PASS: `npm.cmd run build`
  - Exit 0. Next build completed and listed expected app/API routes.
- PASS: `node scripts/qa/check-design-tokens.mjs`
  - Exit 0. No app chart dependencies/imports, raw hex confined to design/token files, spacing uses tokens.

Additional Checks Run
---------------------
- `rg -n '"xlsx"' package.json package-lock.json -S`
  - No direct `"xlsx"` dependency. ExcelJS dependency is present as expected.
- `rg -n 'from "xlsx"|from ''xlsx''|require\("xlsx"|require\(''xlsx''' src tests scripts prisma package.json package-lock.json -S`
  - No SheetJS/xlsx imports.
- `rg -n --glob '!src/generated/**' ... "as any|: any|Promise<any>|@ts-ignore|@ts-expect-error|ts-nocheck|eslint-disable|\w+!\b" src tests scripts prisma -S`
  - No authored escape-hatch matches. Generated Prisma client has expected generated ts-nocheck/any and is ignored by `.gitignore`.
- `rg -n --glob '!node_modules/**' --glob '!.next/**' --glob '!coverage/**' --glob '!.omo/**' "dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function|DOMParser|srcdoc|console\.log|console\.debug|debugger" src tests scripts prisma -S`
  - No production dangerous HTML/debugger hits. `console.log` is confined to QA scripts. One `innerHTML` hit is a Playwright escaping assertion.
- `rg -n --glob '!src/generated/**' ... "taxInvoice\.(update|updateMany|upsert|delete|deleteMany)|bankTransaction\.(update|updateMany|upsert|delete|deleteMany)|tx\.taxInvoice\.(update|updateMany|upsert|delete|deleteMany)|tx\.bankTransaction\.(update|updateMany|upsert|delete|deleteMany)|\$queryRaw|\$executeRaw|Prisma\.raw|queryRawUnsafe|executeRawUnsafe" src tests scripts prisma -S`
  - Production src has no raw update/delete/upsert/queryRaw hits. Raw deleteMany hits are in scoped QA cleanup plus one overbroad test helper finding below.
- `rg -n --glob '!node_modules/**' --glob '!.next/**' --glob '!coverage/**' --glob '!.omo/**' "replacement/mojibake character classes" src tests scripts prisma README.md .env.example -S`
  - No mojibake residue in authored parser/test/script files.
- `node -e "...pure LOC scan..."`
  - No authored TS/TSX/MJS file exceeds 250 pure LOC. Warning-band files: scripts/qa/check-design-tokens.mjs 250, scripts/qa/print-annotation-audit.ts 250, tests/uploads/parsers.test.ts 247, tests/api/uploads.test.ts 236.
- `node -e "...ExcelJS sample workbook header inspection..."`
  - Sample workbooks contain valid Korean headers/sheet names and canonical English alternate headers.
- `git status --short --ignored` and `git check-ignore -v ...`
  - Generated Prisma, build output, local DB, node_modules, and .data are ignored. A root `.debug-journal.md` is ignored only by `.git/info/exclude`.

Findings By Severity
--------------------

CRITICAL
- None.

HIGH
- Overbroad test cleanup deletes all shared raw/upload/annotation data from the default app database.
  - Evidence:
    - tests/api/upload-test-helpers.ts:161-169 resets `PREVIEW_TTL_MS`, removes the preview directory, then calls global `deleteMany()` on `annotationAuditLog`, `transactionAnnotation`, `bankTransaction`, `taxInvoice`, and `uploadBatch`. Only organization deletion is scoped to names starting with `Upload API `.
    - tests/api/uploads.test.ts:22-28, tests/api/transactions.test.ts:14-20, and tests/api/annotations.test.ts:21-27 run this reset before/after suites.
    - src/lib/db/prisma.ts:5 defaults to `file:./prisma/dev.db`; .env.example:1 also points at `file:./prisma/dev.db`.
  - Why this blocks approval:
    - Running `npm.cmd run test -- --run` against the project default DB can erase unrelated local/QA upload batches, raw tax invoices, bank transactions, annotations, and audit logs.
    - It also gives false confidence by making cross-suite contamination disappear via global destructive cleanup instead of scoped fixture ownership or a dedicated test database.
    - This directly violates the requested check for overbroad DB cleanup and the remove-ai-slops/programming perspectives on destructive-action discipline and test isolation.
  - Required fix direction:
    - Use a dedicated test database for Vitest, or scope cleanup by fixture organization/batch/source IDs for every table, including annotations/audit logs. Do not globally delete raw/imported tables in reusable tests that default to dev.db.

MEDIUM
- Temporary debug journal remains in the workspace and is hidden by local git exclude rather than repo hygiene.
  - Evidence:
    - .debug-journal.md:1 identifies it as a debug journal.
    - .debug-journal.md:18-24 lists it under "Artifacts to revert" and says to remove `.debug-journal.md` and the `.git/info/exclude` entry after cleanup.
    - `git check-ignore -v .debug-journal.md` reports `.git/info/exclude:8`, not repo `.gitignore`.
  - Risk:
    - It is not an authored source regression and is not currently untracked in normal git status, but it is a real leftover debug artifact in the workspace and can hide cleanup drift from reviewers.

LOW
- Lint warning remains for TanStack Table under React Compiler.
  - Evidence: `npm.cmd run lint` exits 0 but reports `react-hooks/incompatible-library` at src/features/transactions/transactions-table.tsx:98.
  - Risk: not a current runtime blocker, but it means React Compiler will skip memoizing that component/hook.

- DB URL unit test hard-codes this checkout path.
  - Evidence: tests/db/database-url.test.ts:10 and tests/db/database-url.test.ts:21 use `resolve("D:/vibecoding/BPgroupAccountManage_v01")`.
  - Risk: acceptable for this exact rerun worktree, but brittle if the project is moved or run in CI under a different path.

Checks With No Findings
-----------------------
- ExcelJS migration and async parser use: src/features/uploads/parse-workbook.ts:29-35 creates `new ExcelJS.Workbook()` and awaits `workbook.xlsx.load(...)`. Parser callers await `readWorkbook`. Tests await `workbook.xlsx.writeBuffer()` and parser calls. No invalid async API misuse found.
- SheetJS/xlsx residue: no direct `xlsx` dependency or import found. `.xlsx` filename strings and ExcelJS `workbook.xlsx` APIs are expected.
- Korean header fixes: parser header constants, tests, sample generation script, and generated sample workbooks contain valid Korean sheet/header strings. No mojibake residue found in authored parser/test/sample paths checked.
- PreviewId schema/path safety: src/features/uploads/upload-schemas.ts:53 uses `z.string().trim().uuid()`. src/features/uploads/preview-store.ts:25-35 parses the preview ID inside artifact, consumed, and lock path builders. tests/api/upload-preview-id-safety.test.ts covers traversal/separator/non-UUID rejection through path building and confirm route.
- Confirm request strictness: src/features/uploads/upload-schemas.ts:77-79 uses `.strict()` for `confirmRequestSchema`; tests/api/uploads.test.ts:130-152 verifies client-supplied rows are rejected and no import/batch is written.
- DB URL absolutization: src/lib/db/database-url.ts resolves relative `file:` URLs against project root and leaves absolute/memory URLs unchanged; tests/db/database-url.test.ts covers those cases.
- Full-flow cleanup: scripts/qa/full-flow.ts:112-146 scopes cleanup by Task 8 organization/batches/source row IDs and removes preview artifacts. No overbroad full-flow cleanup found.
- Production raw mutation leaks: authored src has no raw tax/bank update/delete/upsert paths. Annotation writes are limited to tag APIs and tested against raw-row mutation.
- Skipped/focused tests: no authored `.skip`, `.only`, `describe.skip`, `it.skip`, `test.skip`, `describe.only`, `it.only`, or `test.only` matches outside generated/ignored files.

Verdict
-------
FAIL. Gates are green, but the overbroad reusable test cleanup against the default dev SQLite database is a HIGH code-quality and safety issue. Request changes before approval.
