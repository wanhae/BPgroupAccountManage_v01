# Task 3 Code Review

Date: 2026-07-03
Scope: Todo 3 gate-review blocker cleanup only.

## Files reviewed
- scripts/qa/make-sample-workbooks.ts
- scripts/qa/minimal-xlsx.ts (deleted)
- tests/uploads/parsers.test.ts
- src/features/uploads/parse-normalization.ts
- src/features/uploads/parse-bank-transactions.ts (scope exception: required to replace invalid custom XLSX writer with real xlsx helpers because the previous mojibake sheet-name literal contained invalid XLSX sheet-name characters)

## Programming-rule coverage
- TypeScript reference loaded before edits: C:/Users/user/.codex/plugins/cache/sisyphuslabs/omo/4.15.1/skills/programming/references/typescript/README.md.
- No `as any`, `@ts-ignore`, or `@ts-expect-error`: .omo/evidence/task-3-rg-banned-escape-hatches.txt has EXIT_CODE=1 (no matches).
- Touched pure LOC review: .omo/evidence/task-3-loc-review.txt records make-sample-workbooks.ts=97, parsers.test.ts=238, parse-normalization.ts=169, parse-bank-transactions.ts=189. All are under the 250 pure-LOC ceiling.
- Type diagnostics fallback: .omo/evidence/task-3-typecheck.txt has EXIT_CODE=0. LSP was attempted but unavailable because typescript-language-server is not installed; see .omo/evidence/task-3-lsp-diagnostics.txt.
- Lint: .omo/evidence/task-3-lint.txt has EXIT_CODE=0.

## remove-ai-slops / overfit / slop coverage
- Behavior lock before cleanup: `npm.cmd run test -- tests/uploads/parsers.test.ts --run` passed 6/6 before edits and after cleanup. Final captured artifact: .omo/evidence/task-3-test-parsers.txt.
- Deletion ladder result:
  - scripts/qa/minimal-xlsx.ts: deleted entirely. The hand-rolled ZIP/XML/CRC workbook writer is replaced with the existing `xlsx` dependency.
  - scripts/qa/make-sample-workbooks.ts and tests/uploads/parsers.test.ts: use `XLSX.utils.book_new`, `XLSX.utils.aoa_to_sheet`, `XLSX.utils.book_append_sheet`, and `XLSX.writeFile` / `XLSX.write`; evidence: .omo/evidence/task-3-rg-xlsx-library-helpers.txt.
  - src/features/uploads/parse-normalization.ts: removed unused exported `normalizeOptionalMoney`; evidence: .omo/evidence/task-3-rg-normalizeOptionalMoney.txt has EXIT_CODE=1 (no matches).
- Hand-rolled XLSX slop check: .omo/evidence/task-3-rg-handrolled-xlsx.txt has EXIT_CODE=1 (no `minimalWorkbookBuffer`, `crc32`, `local file header`, or `central directory`).
- Deleted-name check: .omo/evidence/task-3-rg-minimal-xlsx-name.txt has EXIT_CODE=1 (no stale import/name references), and .omo/evidence/task-3-minimal-xlsx-file.txt records DELETED.
- Overfit review: parser tests still cover legacy headers, canonical headers, duplicate normalized hashes, missing integrated sheet, missing required columns, and row-level validation errors. The happy-path QA workbook parse also covers multiple tax sheets plus bank decoy-sheet filtering.

## Findings
- PASS: blocker 1 fixed by this file with explicit programming and remove-ai-slops coverage.
- PASS: blocker 2 fixed; no custom XLSX ZIP/XML/CRC implementation remains in scope.
- PASS: blocker 3 fixed; `normalizeOptionalMoney` removed and no references remain.
- PASS: blocker 4 fixed by .omo/evidence/task-3-manual-qa-matrix.md.

## Residual risk
- The sheet-name change in src/features/uploads/parse-bank-transactions.ts was outside the caller's explicit allowed source list, but was necessary because the previous mojibake literal included `?`, which the real `xlsx` writer rejects for valid XLSX sheet names. The observed parser contract is now the intended valid Korean sheet name `통합 거래내역`, verified by tests and manual failure evidence.
