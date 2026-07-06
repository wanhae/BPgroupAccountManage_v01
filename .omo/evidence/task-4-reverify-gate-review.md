# Task 4 Reverify Gate Review

recommendation: APPROVE

originalIntent: Re-verify repaired Todo 4 only for `.omo/plans/bp-excel-upload-annotations.md`: upload preview, confirm import, dedupe, and batch-history APIs for tax invoice and bank transaction Excel uploads.

desiredOutcome: Todo 4 APIs accept multipart preview requests, store server-side preview artifacts, reject client-supplied normalized confirm rows, confirm only valid non-duplicate rows in a transaction, persist upload batch counts, protect double/duplicate confirm/import cases, and leave no Todo 5+ UI/table/tag/dashboard/auth scope drift.

userOutcomeReview: Confirmed. The shipped Todo 4 surface provides `src/app/api/uploads/preview/route.ts`, `src/app/api/uploads/confirm/route.ts`, and `src/app/api/uploads/batches/route.ts`. `confirmRequestSchema` in `src/features/uploads/upload-schemas.ts` is `.strict()` and an independent probe rejected `{ previewId, rows }` with `unrecognized_keys`. Automated tests cover eight upload API scenarios, including strict confirm payload rejection and `bank_transaction` preview/confirm/duplicate protection. Live QA artifacts exist for bank happy and duplicate paths with `insertedRows=2` then `insertedRows=0`, and DB proof shows `bankRows=2`, `bankBatches=2`. Cleanup is currently clean: no port 3000 listener and `.data/upload-previews` absent.

blockers: []

checkedArtifactPaths:
- `.omo/plans/bp-excel-upload-annotations.md`
- `.omo/evidence/task-4-code-review.md`
- `.omo/evidence/task-4-manual-qa-matrix.md`
- `.omo/evidence/task-4-doneclaim.txt`
- `.omo/evidence/task-4-notepad.txt`
- `.omo/evidence/task-4-cleanup.txt`
- `.omo/evidence/task-4-uploads-test.txt`
- `.omo/evidence/task-4-typecheck.txt`
- `.omo/evidence/task-4-lint.txt`
- `.omo/evidence/task-4-strict-schema-probe.txt`
- `.omo/evidence/task-4-upload-bank-happy.txt`
- `.omo/evidence/task-4-upload-bank-duplicate.txt`
- `.omo/evidence/task-4-upload-bank-db-check.txt`
- `.omo/evidence/task-4-loc-review.txt`
- `.omo/evidence/task-4-escape-scan.txt`
- `.omo/evidence/task-4-red-strict-bank.txt`
- `src/app/api/uploads/preview/route.ts`
- `src/app/api/uploads/confirm/route.ts`
- `src/app/api/uploads/batches/route.ts`
- `src/features/uploads/upload-schemas.ts`
- `src/features/uploads/upload-preview-service.ts`
- `src/features/uploads/upload-confirm-service.ts`
- `src/features/uploads/preview-store.ts`
- `tests/api/uploads.test.ts`
- `tests/api/upload-test-helpers.ts`
- `scripts/qa/upload-preview-confirm.ts`
- `package.json`

commandsInspected:
- `npm.cmd run test -- tests/api/uploads.test.ts --run`: exit 0, 1 file passed, 8 tests passed.
- `npm.cmd run typecheck`: exit 0.
- `npm.cmd run lint`: exit 0.
- `npx.cmd tsx -e "...confirmRequestSchema.safeParse({ previewId: 'p1', rows: [...] })..."`: exit 0, `success=false`, `unrecognized_keys`, key `rows`.
- Cleanup probe: `.data/upload-previews missing`; no TCP listener or connection on local port 3000.
- Direct SQLite cleanup probe with `better-sqlite3`: `{"uploadApiOrgs":0,"qaOrg":0,"uploadBatches":0}`.
- Todo 5+ scope scan: `src/app` contains only upload API routes and Todo 1 shell files; no uploads page, transactions page, annotation routes, dashboard, auth, session, or chart package surface found.
- Pure LOC scan for Todo 4 files: production files under 177 pure LOC; `tests/api/uploads.test.ts` at 220 pure LOC warning band but below the 250 defect threshold.
- Escape/slop scan: no `as any`, `@ts-ignore`, `@ts-expect-error`, explicit `any`, test `.only/.skip`, empty catch, dashboard/chart/auth/session/login/role drift in Todo 4 implementation paths. `console.log` hits are confined to the QA script output.

removeAiSlopsAndProgrammingReview:
- Loaded and applied `omo:remove-ai-slops` plus `omo:programming` TypeScript criteria.
- Direct pass found no excessive/deletion-only/tautological tests. The strict confirm test asserts API status plus absence of tax rows and upload batches, not just schema text. The bank test asserts preview counts, confirm counts, raw row count, and upload batch count for both happy and duplicate re-upload.
- No unnecessary production extraction or speculative abstraction found in the Todo 4 repair. `confirmPreviewBody` and `bankWorkbook` are test helpers that directly enable boundary and bank-branch coverage.
- Code review artifact explicitly covers programming guidance, remove-ai-slops categories, overfit checks, LOC warning, and escape-hatch scans. Its claims are supported by inspected files and command evidence.

adversarialClassesRecorded:
- malformed_input
- stale_state
- dirty_worktree
- hung_long_commands
- flaky_tests
- misleading_success_output
- repeated_interruptions
- untrusted external text/prompt injection
- external prompt text N/A

evidenceGaps:
- None blocking. Live tax/bank HTTP QA was verified from saved artifacts rather than rerun, to preserve the current cleanup state with no dev server on port 3000. Automated API tests and schema probe were rerun live.

nonBlockingNotes:
- `tests/api/uploads.test.ts` is 220 pure LOC, a warning-band test file below the 250 pure-LOC defect threshold. Splitting it now would broaden this Todo 4 blocker repair.
- `scripts/qa/upload-preview-confirm.ts` uses `console.log` intentionally for CLI evidence output.
