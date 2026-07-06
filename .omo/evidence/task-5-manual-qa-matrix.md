# Task 5 Manual QA Matrix

Scope: Todo 5 Upload Center at `/uploads`.

| Command / scenario | Expected result | Observed result | Artifact path | Cleanup |
| --- | --- | --- | --- | --- |
| `npm.cmd run typecheck` | TypeScript project compiles with exit code 0. | Reran in this turn; exit code 0. Existing artifact also records `tsc --noEmit` exit 0. | `.omo/evidence/task-5-typecheck.txt` | None. |
| `npm.cmd run lint` | ESLint exits 0 with no Todo 5 errors. | Reran in this turn; exit code 0. One warning remains in concurrent Todo 6 file `src/features/transactions/transactions-table.tsx`; no Todo 5 lint error observed. | `.omo/evidence/task-5-lint.txt` | None. |
| `npx.cmd playwright test tests/e2e/upload-center.spec.ts --project=chromium --reporter=line` | Browser drives Upload Center through tax preview/import, duplicate tax re-preview, bank preview/import, and bad bank workbook error. | Existing Todo 5 Playwright evidence passed 2/2 tests in 4.6s. Not rerun in this evidence-fix turn because existing Playwright evidence was already accepted as passed by gate review. | `.omo/evidence/task-5-upload-center.txt` | Spec cleanup deletes `.data/upload-previews` and rows from upload/tax/bank tables before each test. |
| Failing-first Playwright baseline | Before Upload Center implementation, the browser spec should fail on missing heading/control. | Existing red artifact records failure finding no Upload Center heading/Organization control. | `.omo/evidence/task-5-red-upload-center.txt` | No retained app state required. |
| 375px browser screenshot after tax preview | Organization/source/file controls visible; new=2 duplicate=0 error=0; confirm enabled; preview table usable on mobile width. | Screenshot exists, non-empty, dimensions 375x1465, 59060 bytes. | `.omo/evidence/task-5-upload-375.png` | Retained as required evidence. |
| 768px browser screenshot after tax import | Imported 2 of 2 rows message visible; confirm disabled; batch history includes `sample-tax.xlsx`; tablet layout has no obvious overflow. | Screenshot exists, non-empty, dimensions 768x1652, 73084 bytes. | `.omo/evidence/task-5-upload-768.png` | Retained as required evidence. |
| 1280px browser screenshot after tax and bank imports | Batch history includes `sample-tax.xlsx` and `sample-bank.xlsx`; desktop layout shows Upload Center workspace without overlap. | Screenshot exists, non-empty, dimensions 1280x1229, 80235 bytes. | `.omo/evidence/task-5-upload-1280.png` | Retained as required evidence. |
| Error browser screenshot with bad bank workbook | Missing-sheet alert visible; confirm import remains disabled. | Screenshot exists, non-empty, dimensions 1280x1162, 77902 bytes. | `.omo/evidence/task-5-upload-error.png` | Retained as required evidence. |
| Dangerous HTML / skipped tests scan | No `dangerouslySetInnerHTML`, `innerHTML`, focused/skipped tests, TypeScript escape hatches, debug logs, or stale TODO/FIXME in Todo 5 files. | `rg -n "as any|: any|@ts-ignore|@ts-expect-error|dangerouslySetInnerHTML|innerHTML|\.only\(|\.skip\(|console\.log|TODO|FIXME" src/app/uploads/page.tsx src/features/uploads/ui tests/e2e/upload-center.spec.ts` returned no matches. | `.omo/evidence/task-5-code-review.md` | None. |
| Upload preview cache cleanup check | `.data/upload-previews` should not remain after Todo 5 QA cleanup. | `Test-Path -LiteralPath '.data\upload-previews'` returned `False`. | `.omo/evidence/task-5-notepad.txt` | No cleanup action needed in this turn. |
| Scope isolation check | Todo 5 claim should exclude concurrent Todo 6 transaction work. | Scoped status/hash/line-count artifact lists only Upload Center files and separately marks transaction files as out-of-scope. | `.omo/evidence/task-5-scoped-diff.md` | None; no files reverted or committed. |

## QA Result

PASS for Todo 5 evidence completeness. Product/source/test files were not edited during this evidence-only repair.
