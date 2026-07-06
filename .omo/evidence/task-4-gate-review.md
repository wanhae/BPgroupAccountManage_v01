# Todo 4 Gate Review

recommendation: REJECT

## originalIntent

Independently verify Todo 4 in `.omo/plans/bp-excel-upload-annotations.md`: upload preview, confirm import, duplicate prevention, preview artifacts, TTL, batch history APIs, focused automated tests, live happy/duplicate QA, cleanup, no Todo 5+ scope drift, and recorded adversarial classes.

## desiredOutcome

The user should be able to trust that Todo 4 is complete without relying on executor prose: preview accepts multipart `organizationId`, `sourceType`, and file; preview uses the Todo 3 parsers and stores normalized server-side artifacts; confirm uses only a server-side `previewId`; imports run transactionally with duplicate safety and batch history; evidence covers required edge cases; cleanup and scope boundaries are proven.

## userOutcomeReview

Several core behaviors are implemented and independently verified: preview routes through the parser services, stores `.data/upload-previews/<previewId>.json`, uses TTL metadata with `PREVIEW_TTL_MS`, confirm reads server artifacts and imports inside Prisma transactions, consumed previews return conflict, duplicate re-upload does not create duplicate tax rows, batch history returns batch counts, live tax happy/duplicate QA artifacts exist, cleanup removed preview artifacts and port 3000 is closed.

The DoneClaim is not approval-ready because the confirm request schema is not strict despite the "previewId only / does not accept client normalized rows" criterion, and required review artifacts/coverage are missing. The automated Todo 4 API suite is also tax-only; no test or live artifact proves the `bank_transaction` upload/confirm path.

## blockers

1. `confirmRequestSchema` accepts extra client fields, including a `rows` array, instead of enforcing a previewId-only payload.
   - Source: `src/features/uploads/upload-schemas.ts:75` defines `z.object({ previewId })` without `.strict()`.
   - Source: `src/app/api/uploads/confirm/route.ts:12` parses the JSON body with that schema and passes only `previewId`.
   - Probe run: `npx.cmd tsx -e "import { confirmRequestSchema } from './src/features/uploads/upload-schemas'; const parsed = confirmRequestSchema.safeParse({ previewId: 'p1', rows: [{ rowHash: 'client' }] }); console.log(JSON.stringify(parsed));"` returned `{"success":true,"data":{"previewId":"p1"}}`.
   - Criterion missed: "Confirm accepts previewId only; does not accept client normalized rows."

2. Missing required review artifacts for final-gate approval.
   - Checked paths: `.omo/evidence/task-4-code-review.md` and `.omo/evidence/task-4-manual-qa-matrix.md`.
   - `Test-Path` returned `False` for both.
   - The notepad contains a post-write review summary, but no standalone code review report showing the required programming and remove-ai-slops/overfit criteria coverage.

3. `bank_transaction` API behavior is implemented in code but not proven by Todo 4 tests or live QA evidence.
   - `tests/api/uploads.test.ts` uses `sourceType: "tax_invoice"` only at lines 46, 75, 113, 119, 138, 160, and 180.
   - `rg -n 'bank_transaction|sample-bank|bankTransaction|source: "bank_transaction"' tests\api\uploads.test.ts scripts\qa\upload-preview-confirm.ts .omo\evidence\task-4-notepad.txt .omo\evidence\task-4-upload-happy.txt .omo\evidence\task-4-upload-duplicate.txt .omo\evidence\task-4-uploads-test.txt` only found the QA script enum declaration.
   - Criterion at risk: preview/confirm APIs are source-type APIs and should be evidenced for both Todo 3 parser paths, not only tax invoices.

## checked artifact paths

- `.omo/plans/bp-excel-upload-annotations.md`
- `.omo/evidence/task-4-notepad.txt`
- `.omo/evidence/task-4-uploads-test.txt`
- `.omo/evidence/task-4-typecheck.txt`
- `.omo/evidence/task-4-lint.txt`
- `.omo/evidence/task-4-upload-happy.txt`
- `.omo/evidence/task-4-upload-duplicate.txt`
- `.omo/evidence/task-4-cleanup.txt`
- `.omo/evidence/task-4-red-uploads.txt`
- `.omo/evidence/task-4-loc-review.txt`
- `.omo/evidence/task-4-escape-scan.txt`
- `.omo/evidence/task-4-dirty-worktree.txt`
- `.omo/evidence/task-4-sample-workbooks.txt`
- `.omo/evidence/task-4-manual-db-reset.txt`
- `src/app/api/uploads/preview/route.ts`
- `src/app/api/uploads/confirm/route.ts`
- `src/app/api/uploads/batches/route.ts`
- `src/features/uploads/upload-errors.ts`
- `src/features/uploads/upload-schemas.ts`
- `src/features/uploads/preview-store.ts`
- `src/features/uploads/upload-preview-service.ts`
- `src/features/uploads/upload-confirm-service.ts`
- `tests/api/uploads.test.ts`
- `tests/api/upload-test-helpers.ts`
- `scripts/qa/upload-preview-confirm.ts`
- `prisma/schema.prisma`
- `package.json`

## verifier commands

- `npm.cmd run test -- tests/api/uploads.test.ts --run` passed: 1 file, 6 tests.
- `npm.cmd run typecheck` passed.
- `npm.cmd run lint` passed.
- `npx.cmd tsx -e "import { confirmRequestSchema } from './src/features/uploads/upload-schemas'; const parsed = confirmRequestSchema.safeParse({ previewId: 'p1', rows: [{ rowHash: 'client' }] }); console.log(JSON.stringify(parsed));"` showed extra client `rows` are accepted/stripped.
- `Test-Path -LiteralPath '.omo\evidence\task-4-code-review.md'; Test-Path -LiteralPath '.omo\evidence\task-4-manual-qa-matrix.md'` returned `False`, `False`.
- `.data/upload-previews` check returned `missing`.
- TCP probe for `127.0.0.1:3000` returned `port3000=closed`.
- Scope drift scan for dashboard/chart/auth/forecast/classification/master/matching terms under `src`, `tests`, and `package.json` returned no matches.
- Escape/slop scan found no skipped tests, `as any`, `@ts-ignore`, `@ts-expect-error`, explicit `any`, or non-null assertion in Todo 4 paths.

## direct slop and programming review

- Loaded and applied `omo:remove-ai-slops` and `omo:programming` TypeScript criteria.
- No Todo 4 source file exceeds the 250 pure-LOC ceiling; largest production file is `upload-confirm-service.ts` at 177 pure LOC.
- No skipped tests or TypeScript escape hatches were found in the Todo 4 paths.
- Tests are behavior-oriented rather than deletion-only or tautological for the tax path, but the suite is under-covered for bank uploads and the confirm extra-field boundary.
- Service extraction appears justified by route/service separation and preview-store responsibilities; no clear speculative production abstraction blocker found.

## non_blocking_verified

- Preview route accepts multipart `organizationId`, `sourceType`, and file.
- Preview service calls `parseTaxInvoicesWorkbook` / `parseBankTransactionsWorkbook`, compares row hashes against the DB, writes server-side artifacts, and returns counts/rows/errors.
- TTL default is `30 * 60 * 1000`; override uses `PREVIEW_TTL_MS`.
- Confirm rejects artifacts with row validation errors.
- Confirm imports new rows inside `prisma.$transaction`, records `uploadBatch`, and marks/removes the artifact.
- Double confirm safety is tested with concurrent requests and uses a lock plus consumed marker.
- Duplicate tax re-upload is tested and live-QA evidenced.
- Batch route returns ids, organization/source, file metadata, status, timestamps, and row counts.
- Cleanup evidence and verifier checks show no preview artifacts and no dev server on port 3000.
- Scope drift scan found no Todo 5+ UI/table/tag/dashboard/auth additions in Todo 4 paths.

## exact evidence gaps

- No code-review artifact with explicit programming/remove-ai-slops/overfit criterion coverage.
- No manual QA matrix artifact.
- No test or live artifact demonstrating `bank_transaction` preview/confirm/import/duplicate behavior.
- No test rejecting confirm payloads that include client normalized rows; direct schema probe shows extra `rows` are accepted and stripped.

## AdversarialVerify

verdict: "needs-fix"

evidence:
- `.omo/evidence/task-4-gate-review.md`
- `.omo/evidence/task-4-notepad.txt`
- `.omo/evidence/task-4-uploads-test.txt`
- `src/features/uploads/upload-schemas.ts:75`
- `src/app/api/uploads/confirm/route.ts:12`
- `tests/api/uploads.test.ts:46`
- `npm.cmd run test -- tests/api/uploads.test.ts --run`
- `npm.cmd run typecheck`
- `npm.cmd run lint`
- `npx.cmd tsx -e ...confirmRequestSchema.safeParse({ previewId: 'p1', rows: [...] })...`

findings:
- `confirmRequestSchema` must be strict or otherwise reject extra normalized-row/client fields.
- Add missing review artifacts or rerun the required code-review/manual QA reporting path.
- Add bank upload/confirm evidence, preferably automated API tests plus a live QA artifact.

non_blocking_notes:
- Existing tax-path implementation and evidence are mostly strong.
- Live duplicate QA proves duplicate tax re-upload does not insert raw duplicates.
- Cleanup checks passed.

repro:
- `npm.cmd run test -- tests/api/uploads.test.ts --run`
- `npm.cmd run typecheck`
- `npm.cmd run lint`
- `npx.cmd tsx -e "import { confirmRequestSchema } from './src/features/uploads/upload-schemas'; const parsed = confirmRequestSchema.safeParse({ previewId: 'p1', rows: [{ rowHash: 'client' }] }); console.log(JSON.stringify(parsed));"`
- `Test-Path -LiteralPath '.omo\evidence\task-4-code-review.md'; Test-Path -LiteralPath '.omo\evidence\task-4-manual-qa-matrix.md'`

confidence: 0.9
