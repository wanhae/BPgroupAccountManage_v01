# Task 5 Code Review Evidence

Review target: Todo 5 Upload Center only.

Skill coverage:
- `omo:programming` loaded and applied with the TypeScript reference.
- `omo:remove-ai-slops` loaded and applied as a review-only pass. No product/source/test edits were made in this evidence-fix turn.

Scoped files reviewed:
- `src/app/uploads/page.tsx`
- `src/features/uploads/ui/upload-api.ts`
- `src/features/uploads/ui/upload-batch-history.tsx`
- `src/features/uploads/ui/upload-center.module.css`
- `src/features/uploads/ui/upload-center.tsx`
- `src/features/uploads/ui/upload-preview-table.tsx`
- `tests/e2e/upload-center.spec.ts`

## Programming Review

| Area | Result | Evidence |
| --- | --- | --- |
| TypeScript compile | PASS | `npm.cmd run typecheck` exited 0 in this turn; existing captured artifact `.omo/evidence/task-5-typecheck.txt` also exits 0. |
| Lint | PASS with out-of-scope warning | `npm.cmd run lint` exited 0 in this turn. The only warning is `react-hooks/incompatible-library` in `src/features/transactions/transactions-table.tsx`, a concurrent Todo 6 file outside this Todo 5 claim. Existing captured artifact: `.omo/evidence/task-5-lint.txt`. |
| Boundary parsing | PASS | `upload-api.ts` parses API payloads with Zod schemas before returning typed UI state. `previewWorkbook` parses preview responses by selected source type; confirm and batch responses are schema-parsed. |
| Type escape hatches | PASS | `rg -n "as any|: any|@ts-ignore|@ts-expect-error"` over Todo 5 paths returned no matches. No non-null assertions were observed in reviewed TS/TSX. |
| Variant coverage | PASS | Upload source labels use `satisfies Record<UploadSourceType, string>`. Preview parsing and preview columns switch over the current upload source union; cell rendering switch covers all declared column keys. |
| Readonly/data contracts | PASS | Component props and API DTO types use `Readonly` and readonly arrays. UI state mutation is confined to React state setters. |
| Framework exception | PASS | `src/app/uploads/page.tsx` uses the required Next.js default page export and maps DB organizations to the narrow `UploadCenter` prop shape. |
| Dangerous HTML | PASS | `rg -n "dangerouslySetInnerHTML|innerHTML"` over Todo 5 paths returned no matches. Workbook text is rendered through React text nodes in table cells and alerts. |
| Skipped/focused tests | PASS | `rg -n "\.only\(|\.skip\(" tests/e2e/upload-center.spec.ts` returned no matches. |
| API request behavior | PASS | `upload-api.ts` uses one internal `requestJson` wrapper with a 15s `AbortController`, JSON response handling, and API error message parsing. No unbounded request path was found. |

## Remove-AI-Slops Review

| Category | Result | Notes |
| --- | --- | --- |
| Obvious comments | PASS | Production Todo 5 files have no restatement comments. The E2E spec keeps Given/When/Then comments, which the skill explicitly preserves. |
| Over-defensive code | PASS | Guards in `UploadCenter` protect user-triggered UI actions and selected-file nullability. Zod parsing remains at API response boundaries. No empty catch or catch-and-swallow block exists. |
| Excessive complexity | PASS | Upload responsibilities are split across page shell, API adapter, center component, preview table, batch history, CSS, and E2E spec. No nested ternary or deep boolean chain was found. |
| Needless abstraction | PASS | Extracted files have concrete responsibilities: API adapter, batch history, preview table, center composition, route page, and E2E surface test. |
| Boundary violations | PASS | UI code calls only internal Next upload API routes and imports UI/API-local modules. It does not import DB drivers or parser internals. |
| Dead code/debug leftovers | PASS | `rg -n "console\.log|TODO|FIXME"` over Todo 5 paths returned no matches. |
| Duplication | PASS | Source labels are repeated in center/history for local display needs but remain typed with `Record<UploadSourceType, string>`. No unsafe shared abstraction was introduced. |
| Performance equivalence | PASS | No risky algorithm changes or hidden repeated network/database calls were found in Todo 5 UI code. Batch history display caps to 8 rows. |
| Behavior coverage | PASS | `tests/e2e/upload-center.spec.ts` drives `/uploads` through tax preview/import, duplicate re-preview disabled confirm, bank preview/import, and bad bank workbook error with confirm disabled. Existing pass artifact: `.omo/evidence/task-5-upload-center.txt`. |
| Oversized modules | PASS for TS/TSX/test; note for CSS | TS/TSX/test pure LOC are below 250. CSS is 301 pure lines by the simple line-count command; it is a style module, not TypeScript logic, and is intentionally kept as one colocated upload-center stylesheet for this Todo 5 evidence-only fix. |

## Overfit / Slop Criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Excessive/useless tests | PASS | `tests/e2e/upload-center.spec.ts` has two E2E tests, each driving a distinct user outcome: successful tax/bank preview-confirm history and bad bank workbook error. The assertions check row counts, visible workbook values, disabled/enabled confirm states, import messages, and screenshot artifacts rather than unused setup-only behavior. |
| Deletion-only tests | PASS | The E2E spec does not test that code was deleted or that a requested removal occurred. Duplicate workbook coverage is behavior-facing: after re-previewing the same tax workbook, `new-row-count` is `0`, `duplicate-row-count` is `2`, and `Confirm import` is disabled. |
| Tautological tests | PASS | Assertions are not self-confirming render checks. They require live browser actions through `/uploads`, selected organization/source/file inputs, API-backed preview/confirm calls, and visible outcomes such as `Alpha Co`, `Customer deposit`, `Imported 2 of 2 rows.`, and a sheet error alert for the bad workbook. |
| Implementation-mirroring tests | PASS | The spec interacts through accessible labels, roles, button names, and user-visible `data-testid` counters. It does not import `UploadCenter`, `previewWorkbook`, `confirmPreview`, `listBatches`, component state, or `upload-api.ts` schemas, so it is not mirroring implementation internals. |
| Unnecessary extraction/parsing/normalization | PASS | Todo 5 UI extraction is responsibility-based: `upload-center.tsx` owns form state and actions, `upload-api.ts` owns fetch/Zod response boundary parsing, `upload-preview-table.tsx` owns count/table/error rendering, and `upload-batch-history.tsx` owns capped history display. The only normalization observed is required UI shaping: `parsePreviewResponse` adds `sourceType` to parsed rows so `PreviewTable` can render source-specific columns safely. |
| Behavior-facing E2E evidence | PASS | The E2E spec uses real browser navigation to `/uploads`, real file inputs with generated `.xlsx` workbooks, real preview/confirm/batch API flows, SQLite setup/reset, and screenshots at 375, 768, 1280, and error states. Existing captured artifact: `.omo/evidence/task-5-upload-center.txt`. |
| Mocks/fixtures risk | PASS, low risk | No Playwright route mocks or API stubs were found in `tests/e2e/upload-center.spec.ts`. Fixture risk is bounded to generated sample workbook files under `.omo/evidence`; the test still exercises the live UI/API/database path and resets `.data/upload-previews` plus upload tables between cases. |

## File Size Review

| File | Lines | Pure LOC | SHA256 |
| --- | ---: | ---: | --- |
| `src/app/uploads/page.tsx` | 11 | 10 | `4258F3312B621FC848511345E559D0E7B63435D32071EF26DC368982F544BFCC` |
| `src/features/uploads/ui/upload-api.ts` | 203 | 177 | `FD887782D69A68F8FD86598F19058363AF455C3A6FDF6BDDB643C7A8A32748FC` |
| `src/features/uploads/ui/upload-batch-history.tsx` | 37 | 33 | `EC8A2C7E3B84D1A3E71FF783CA3D168B7A75E0CC780CF2A5BCFD494591D7F198` |
| `src/features/uploads/ui/upload-center.module.css` | 351 | 301 | `ADDFB354DD6873217109224604424D7D7AA1ADDFDD6B82058444F7B27681AF14` |
| `src/features/uploads/ui/upload-center.tsx` | 200 | 178 | `B4D5C6D6F0041DE6A42D786986A0A1A58BFEE6194494360EEA071971C78C0FCF` |
| `src/features/uploads/ui/upload-preview-table.tsx` | 164 | 153 | `9F44005B608A22C493057052973C5AC8A1F21ED349B9FF854FFE278E38B84819` |
| `tests/e2e/upload-center.spec.ts` | 123 | 92 | `5FCC912F496EE2639FE47F047C84C63CA2E68FED9AFCB9E6DA83FF4833640078` |

## Design And Token Drift

Result: PASS.

Observed from source and screenshots:
- Uses existing design tokens such as `--color-ink`, `--color-canvas`, `--color-lifted`, spacing tokens, and radius tokens.
- Primary CTA is Ink Black, not orange.
- Controls have 44px+ targets, focus-visible outlines, responsive grids, and table horizontal scrolling for narrow widths.
- Screenshot artifacts are non-empty and match requested widths:
  - `.omo/evidence/task-5-upload-375.png` 375x1465, 59060 bytes.
  - `.omo/evidence/task-5-upload-768.png` 768x1652, 73084 bytes.
  - `.omo/evidence/task-5-upload-1280.png` 1280x1229, 80235 bytes.
  - `.omo/evidence/task-5-upload-error.png` 1280x1162, 77902 bytes.

## Scope Boundaries

Result: PASS for Todo 5 claim.

Todo 5 claim includes only the Upload Center files listed above plus Todo 5 evidence artifacts. Concurrent Todo 6 transaction files are out-of-scope and are not included in this review result, even though the lint command currently reports one warning there.

Scoped proof artifact: `.omo/evidence/task-5-scoped-diff.md`.

## Final Review Result

No critical Todo 5 defect was found. No source or test file was changed during this evidence-only repair. The previously rejected evidence blockers are addressed by:
- This programming/remove-ai-slops code review artifact.
- `.omo/evidence/task-5-manual-qa-matrix.md`.
- `.omo/evidence/task-5-scoped-diff.md`.
