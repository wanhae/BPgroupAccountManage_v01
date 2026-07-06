# Task 5 Reverify Gate Review

recommendation: REJECT

originalIntent: Re-verify repaired Todo 5 only for `.omo/plans/bp-excel-upload-annotations.md`: Upload Center UI at `/uploads`, responsive to 375 px, wired to live upload preview/confirm/batch APIs, with design compliance, focused browser evidence, scoped Todo 5 artifacts, and no Todo 6/7+ claim bleed.

desiredOutcome: A user can open `/uploads`, choose organization and source type, upload `.xlsx`/`.xls` tax invoice or bank transaction workbooks, see preview counts/rows/errors, confirm only valid new rows, see batch history refresh, and see bad-workbook errors with confirm disabled. Gate evidence must include typecheck/lint, Playwright evidence/screenshots, manual QA matrix, code review with programming plus remove-ai-slops/overfit coverage, scoped Todo 5 status/hash/line counts excluding Todo 6, cleanup proof, and no Todo 7+ scope drift.

userOutcomeReview: The product behavior and visual evidence are supported, but the repaired evidence packet still misses one required gate coverage item. Todo 5 source shows real Upload Center API wiring, disabled confirm logic, row/error rendering, and batch history. Browser evidence and screenshots show mobile/desktop/error states. Current typecheck/lint pass. The scoped artifact now lists Todo 5 files and excludes Todo 6. However, `.omo/evidence/task-5-code-review.md` does not explicitly cover the overfit-test classes required by the gate prompt: excessive/useless tests, deletion-only tests, tests that merely verify requested removal, tautological tests, implementation-mirroring tests, or unnecessary production extraction/parsing/normalization. Direct inspection found the E2E test behavior-facing, but report coverage itself is missing.

blockers:
- Missing explicit overfit-test criterion coverage in `.omo/evidence/task-5-code-review.md`. `rg -n "overfit|tautolog|deletion|requested removal|implementation-mirroring|mirroring|useless|excessive|behavior-facing|mock|remove-ai-slops|programming" .omo/evidence/task-5-code-review.md .omo/evidence/task-5-manual-qa-matrix.md .omo/evidence/task-5-scoped-diff.md` returned only the skill-name lines for programming/remove-ai-slops, not the required overfit classes. The developer gate requires rejection when report coverage is absent, missing, or unsupported.

checkedArtifactPaths:
- `.omo/plans/bp-excel-upload-annotations.md`
- `DESIGN.md`
- `.omo/evidence/task-5-code-review.md`
- `.omo/evidence/task-5-manual-qa-matrix.md`
- `.omo/evidence/task-5-scoped-diff.md`
- `.omo/evidence/task-5-doneclaim.txt`
- `.omo/evidence/task-5-notepad.txt`
- `.omo/evidence/task-5-upload-center.txt`
- `.omo/evidence/task-5-red-upload-center.txt`
- `.omo/evidence/task-5-typecheck.txt`
- `.omo/evidence/task-5-lint.txt`
- `.omo/evidence/task-5-upload-375.png`
- `.omo/evidence/task-5-upload-768.png`
- `.omo/evidence/task-5-upload-1280.png`
- `.omo/evidence/task-5-upload-error.png`
- `src/app/uploads/page.tsx`
- `src/features/uploads/ui/upload-api.ts`
- `src/features/uploads/ui/upload-batch-history.tsx`
- `src/features/uploads/ui/upload-center.module.css`
- `src/features/uploads/ui/upload-center.tsx`
- `src/features/uploads/ui/upload-preview-table.tsx`
- `tests/e2e/upload-center.spec.ts`

verifiedEvidence:
- Todo 5 scope read from plan lines 128-133. It requires `src/app/uploads/page.tsx`, upload UI modules, DESIGN.md styling, disabled confirm when no valid new rows or import pending, 375 px usability, and Playwright evidence.
- DESIGN.md constraints checked for warm cream canvas, Ink Black primary CTAs, pill controls/buttons, 44px+ targets, no orange primary CTA, and responsive breakpoints.
- Current Todo 5 file status/hash/line-count packet matches `.omo/evidence/task-5-scoped-diff.md` exactly for all seven Todo 5 paths.
- Source write times for Todo 5 product/test files are 17:00-17:03, while repaired evidence files are 17:17-17:18, supporting the claim that the evidence fixer did not edit product/source/test files.
- `src/app/uploads/page.tsx` loads organizations and renders `UploadCenter`.
- `src/features/uploads/ui/upload-center.tsx` implements organization/source/file selection, preview, confirm, disabled confirm conditions, batch refresh, and error/success display.
- `src/features/uploads/ui/upload-api.ts` posts multipart preview to `/api/uploads/preview`, confirms through `/api/uploads/confirm`, lists batches through `/api/uploads/batches`, and parses responses with Zod.
- `src/features/uploads/ui/upload-preview-table.tsx` renders preview counts, source-specific table columns, and row errors through React text nodes.
- `tests/e2e/upload-center.spec.ts` drives the browser through tax preview/import, duplicate tax preview with confirm disabled, bank preview/import, bad bank workbook error, and screenshots at the required sizes.
- Screenshots inspected: 375 px preview, 1280 px completed tax/bank history, and error state. They show the required Upload Center states without visible overlap or orange primary CTA.
- Current `npm.cmd run typecheck` exits 0.
- Current `npm.cmd run lint` exits 0 with one warning in out-of-scope Todo 6 file `src/features/transactions/transactions-table.tsx`.
- `.data/upload-previews` is absent and `.data` is empty.
- No listener was found on ports 3000-3003.
- Todo 5 paths have no matches for `as any`, `: any`, `@ts-ignore`, `@ts-expect-error`, `dangerouslySetInnerHTML`, `innerHTML`, `.only(`, `.skip(`, `console.log`, `TODO`, or `FIXME`.
- Todo 7+ scope scan over Todo 5 files found no annotation/tag editing API or UI; matches were only incidental strings such as `stage`.

exactEvidenceGaps:
- `.omo/evidence/task-5-code-review.md` explicitly declares `omo:programming` and `omo:remove-ai-slops`, and it includes a remove-ai-slops category table, but it does not explicitly mention or evaluate the required overfit-test classes. This is the only blocking gap found in this reverify pass.

nonBlockingNotes:
- The direct reviewer pass did not find deletion-only, tautological, mock-driven, or implementation-mirroring behavior in `tests/e2e/upload-center.spec.ts`; the rejection is for missing required report coverage, not for a confirmed product/test defect.
- `src/features/uploads/ui/upload-center.module.css` is 301 pure LOC. The code-review artifact notes this as CSS, not TS/TSX logic. I did not treat it as a blocker for this Todo 5 gate because the required programming-size criterion is TypeScript-focused here and the CSS is a single colocated style module for one page surface.
- `test-results/.last-run.json` remains, but no upload preview cache or dev server listener remains. I did not treat Playwright's last-run marker as a dev-server or upload-preview artifact.
