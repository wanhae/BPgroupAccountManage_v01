# Todo 7 Gate Review

## recommendation

REJECT

## blockers

1. Cleanup claim is unsupported and contradicted by the audit script behavior. `scripts/qa/print-annotation-audit.ts:31` seeds the E2E transaction fixture and `scripts/qa/print-annotation-audit.ts:36` applies annotation tags, but the script has no post-run `reset`. After running `npx.cmd tsx scripts/qa/print-annotation-audit.ts`, a direct SQLite read showed `Upload API Transactions E2E` still present with `taxRows=2`, `bankRows=2`, `annotations=3`, and `audits=2`. This violates the requested "cleanup no dev server/fixtures left" criterion and contradicts `.omo/evidence/task-7-manual-qa-matrix.md` / `.omo/evidence/task-7-doneclaim.txt` cleanup claims. I then ran the reset helper to avoid leaving my verification fixture behind; a follow-up read showed organization count `0`.
2. The annotation APIs are tag-only in mutation effect, but they do not strictly accept only tag-edit payload shapes. `src/features/annotations/annotation-tag-api.ts:11` and `src/features/annotations/annotation-tag-api.ts:17` use non-strict `z.object(...)` schemas. A direct route probe posted `categoryL1: "SHOULD_NOT_BE_ACCEPTED"` with a valid tag update and received HTTP `200`; the field was ignored and `categoryL1` remained `null`. That means the DoneClaim statement that the APIs "accept only" tag fields is not supported if acceptance means strict rejection of non-tag annotation fields.

## originalIntent

Todo 7 was intended to add tags-only annotation editing for imported tax invoice and bank transaction rows: one-row tag update, selected-row bulk tag application for the currently visible source type, normalized JSON-text tags, audit history, raw transaction immutability, tag chips/editor UI, and evidence that API/browser/raw-unchanged checks pass with no leftover dev server or fixtures.

## desiredOutcome

The user should be able to add, clear, and bulk-apply tags without changing raw uploaded rows; every tag mutation should write `transaction_annotations` and `annotation_audit_logs` only, with before/after/actor/timestamp audit data; no UI/API should expose non-tag annotation editing; and the evidence packet should prove those behaviors and leave no running server or fixture data behind.

## userOutcomeReview

The core user behavior is mostly implemented and observed. The tag routes exist, the UI exposes tag chips/editors, bulk selection is driven by the current transaction tab/table, persisted tags read back into the table, audit logs are created, and raw tax/bank snapshots remain stable during annotation writes. Korean tags, comma/Enter entry, duplicate trimming/deduplication, clearing tags, and reload persistence are covered by tests and direct inspection.

The shipped evidence does not fully satisfy the requested outcome because cleanup is not true after the raw-unchanged audit command, and the API boundary is not strict against extra non-tag annotation keys even though those keys are not mutated.

## checkedArtifactPaths

- `.omo/plans/bp-excel-upload-annotations.md`
- `.omo/evidence/task-7-doneclaim.txt`
- `.omo/evidence/task-7-code-review.md`
- `.omo/evidence/task-7-manual-qa-matrix.md`
- `.omo/evidence/task-7-notepad.txt`
- `.omo/evidence/task-7-api-test.txt`
- `.omo/evidence/task-7-typecheck.txt`
- `.omo/evidence/task-7-lint.txt`
- `.omo/evidence/task-7-tags.txt`
- `.omo/evidence/task-7-tags-1280.png`
- `.omo/evidence/task-7-tags-manual.txt`
- `.omo/evidence/task-7-raw-unchanged.txt`
- `src/app/api/annotations/tags/route.ts`
- `src/app/api/annotations/tags/bulk/route.ts`
- `src/features/annotations/annotation-tag-api.ts`
- `src/lib/db/transaction-annotations.ts`
- `src/features/transactions/tag-editor.tsx`
- `src/features/transactions/tag-editor-api.ts`
- `src/features/transactions/transaction-table-columns.tsx`
- `src/features/transactions/transactions-table.tsx`
- `src/features/transactions/transaction-query-service.ts`
- `tests/api/annotations.test.ts`
- `tests/e2e/tag-annotations.spec.ts`
- `scripts/qa/print-annotation-audit.ts`
- `scripts/qa/seed-transactions-e2e.ts`

## directVerification

- `npm.cmd run test -- tests/api/annotations.test.ts --run`: PASS, 1 file / 4 tests.
- `npm.cmd run typecheck`: PASS.
- `npm.cmd run lint`: PASS exit 0 with one existing TanStack Table React Compiler warning in `src/features/transactions/transactions-table.tsx:98`.
- `npx.cmd playwright test tests/e2e/tag-annotations.spec.ts --project=chromium --reporter=line`: failed when no server was listening on port 3000; after starting a temporary hidden dev server, PASS, 1 Chromium test. The temporary server was stopped and port 3000 was closed afterward.
- `npx.cmd tsx scripts/qa/print-annotation-audit.ts`: PASS for raw stability and audit creation, but left E2E fixture rows in `prisma/dev.db` until reset manually.
- Screenshot `.omo/evidence/task-7-tags-1280.png` was inspected and shows the transaction table, tag chips, and tag editor controls with raw/annotation separation.

## slopAndProgrammingReview

Loaded and applied `omo:remove-ai-slops` and `omo:programming` criteria directly. The Todo 7 files had no scoped `as any`, `as unknown`, `@ts-ignore`, `@ts-expect-error`, skipped/only tests, empty catch blocks, or files above the 250 pure-LOC ceiling. The API and E2E tests assert observable behavior rather than only implementation shape. The code review report explicitly includes programming and remove-AI-slops coverage, but that report did not catch the cleanup gap or non-strict payload acceptance.

Pure LOC counts checked: `src/lib/db/transaction-annotations.ts` 205, `src/features/annotations/annotation-tag-api.ts` 47, tag routes 17 each, `tag-editor.tsx` 152, `tag-editor-api.ts` 111, `transaction-table-columns.tsx` 142, `transactions-table.tsx` 179, `tests/api/annotations.test.ts` 129, `tests/e2e/tag-annotations.spec.ts` 57, `scripts/qa/print-annotation-audit.ts` 166.

## exactEvidenceGaps

- `.omo/plans/bp-excel-upload-annotations.md` still shows Todo 7 as unchecked (`- [ ] 7...`) despite a DoneClaim. This is an artifact inconsistency rather than the primary product blocker.
- `.omo/evidence/task-7-manual-qa-matrix.md` says the audit script cleanup is handled, but `scripts/qa/print-annotation-audit.ts` does not reset after seeding and a direct DB read proved fixture rows were left.
- `.omo/evidence/task-7-code-review.md` says the API schemas accept only tag payload fields, but a direct probe with `categoryL1` returned HTTP `200`; the route ignored the field rather than rejecting it.
- The Playwright command listed by the user does not self-start the app server. It passes only when a dev server is already running, matching the manual matrix but not the bare command.
