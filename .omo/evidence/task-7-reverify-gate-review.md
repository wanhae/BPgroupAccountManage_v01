# Task 7 Reverify Gate Review

## recommendation

APPROVE

## blockers

None.

## originalIntent

Todo 7 was intended to add tags-only annotation editing for imported tax invoice and bank transaction rows: single-row tag updates, selected visible-source bulk tag application, normalized JSON-text tags, Korean tag support, clear-tags behavior, audit history, and raw transaction immutability. The earlier rejection specifically required strict rejection of extra non-tag API fields and fixture cleanup from the annotation audit script.

## desiredOutcome

The user should be able to add, clear, and bulk-apply tags without changing raw uploaded rows. Every tag mutation should write only `transaction_annotations` and `annotation_audit_logs`, audit rows should include before/after/actor/timestamp data, non-tag annotation fields should not be editable through UI or API, and the QA/evidence commands should leave no dev server or fixture data behind.

## userOutcomeReview

The repaired Todo 7 implementation satisfies the user-visible outcome. The API schemas in `src/features/annotations/annotation-tag-api.ts` are strict Zod objects for both single and bulk tag payloads. `tests/api/annotations.test.ts` covers single-row extra `categoryL1` rejection and bulk extra `cashflowClass` rejection, and asserts no annotation/audit writes occur on those failures.

The tag services in `src/lib/db/transaction-annotations.ts` normalize tags by splitting comma-delimited entries, trimming whitespace, dropping empty strings, and deduplicating while preserving first-seen order. Single update, clear tags, bulk update, Korean tags, audit capture, and raw row immutability are covered by API tests and raw audit evidence.

The UI surface is tag-only: `src/features/transactions/tag-editor.tsx` exposes tag edit/clear controls and `BulkTagEditor`; `src/features/transactions/transaction-table-columns.tsx` displays `categoryL1`, `cashflowClass`, and `memo` only as text columns. No non-tag annotation mutation route was found under `src/app/api/annotations`.

The audit script now captures the fixture organization/source IDs and deletes only those fixture audit logs, annotations, bank rows, tax rows, upload batches, and organization row. Its cleanup receipt and an independent read-only SQLite probe both show zero remaining fixture rows/annotations/audits for the captured IDs.

## checkedArtifactPaths

- `.omo/plans/bp-excel-upload-annotations.md`
- `.omo/evidence/task-7-gate-review.md`
- `.omo/evidence/task-7-fixer-doneclaim.txt`
- `.omo/evidence/task-7-doneclaim.txt`
- `.omo/evidence/task-7-code-review.md`
- `.omo/evidence/task-7-manual-qa-matrix.md`
- `.omo/evidence/task-7-notepad.txt`
- `.omo/evidence/task-7-red-strict-schema.txt`
- `.omo/evidence/task-7-api-test.txt`
- `.omo/evidence/task-7-typecheck.txt`
- `.omo/evidence/task-7-lint.txt`
- `.omo/evidence/task-7-tags.txt`
- `.omo/evidence/task-7-tags-1280.png`
- `.omo/evidence/task-7-tags-manual.txt`
- `.omo/evidence/task-7-raw-unchanged.txt`
- `.omo/evidence/task-7-cleanup-probe.txt`
- `src/features/annotations/annotation-tag-api.ts`
- `src/app/api/annotations/tags/route.ts`
- `src/app/api/annotations/tags/bulk/route.ts`
- `src/lib/db/transaction-annotations.ts`
- `src/features/transactions/tag-editor.tsx`
- `src/features/transactions/tag-editor-api.ts`
- `src/features/transactions/transaction-table-columns.tsx`
- `src/features/transactions/transactions-table.tsx`
- `tests/api/annotations.test.ts`
- `tests/e2e/tag-annotations.spec.ts`
- `scripts/qa/print-annotation-audit.ts`
- `scripts/qa/seed-transactions-e2e.ts`

## directVerification

- `npm.cmd run test -- tests/api/annotations.test.ts --run`: PASS, 1 file / 6 tests.
- `npm.cmd run typecheck`: PASS.
- `npm.cmd run lint`: PASS with 0 errors and 1 warning for the existing TanStack Table React Compiler incompatibility at `src/features/transactions/transactions-table.tsx:98`.
- `npx.cmd tsx scripts/qa/print-annotation-audit.ts`: PASS. Output included `bankRawStable=true`, `taxRawStable=true`, `annotationCount=2`, `auditLogCount=2`, and cleanup remaining counts all `0`.
- Independent read-only SQLite probe after the audit command: PASS. `fixtureOrganizations=0`, `fixtureBankRows=0`, `fixtureTaxRows=0`, `remainingAnnotations=0`, `remainingAudits=0` for the captured source IDs.
- Port/process checks: PASS. No listener on port `3000`; no matching `next` or `playwright` Node process.
- `.omo/evidence/task-7-tags.txt`: PASS evidence for the Playwright E2E, 1 Chromium test passed.
- `.omo/evidence/task-7-tags-1280.png`: inspected; shows persisted bank tags after reload, including Korean/bulk tags, with raw/annotation separation.

## slopAndProgrammingReview

Loaded and applied `omo:remove-ai-slops`, `omo:programming`, and the TypeScript programming reference. Direct pass found:

- No skipped/focused tests in `src`, `tests`, or `scripts`.
- No scoped Todo 7 `as any`, `as unknown`, `@ts-ignore`, or `@ts-expect-error` use. Hits were limited to generated Prisma client files or QA script console output.
- API tests assert observable HTTP/database behavior, not only implementation shape.
- Extra-field rejection tests are not deletion-only or tautological; they fail the exact prior bug class and assert no writes.
- No unnecessary production abstraction added by the repair.
- `scripts/qa/print-annotation-audit.ts` measures exactly 250 pure LOC. Under the loaded criteria this is acceptable but in the warning band; any future additions should split the script first.

The refreshed code review report explicitly includes Programming Review and Remove-AI-Slops Review sections, including strictness, escape-hatch, skipped-test, oversized-module, missing-coverage, cleanup, and boundary checks.

## exactEvidenceGaps

- `.omo/plans/bp-excel-upload-annotations.md` still shows Todo 7 unchecked (`- [ ] 7...`). This is an artifact-status inconsistency, not a blocker for the repaired Todo 7 behavior because source, tests, QA evidence, and direct reruns support completion.
- `scripts/qa/print-annotation-audit.ts` is exactly 250 pure LOC. Not a blocker at exactly the ceiling, but future edits should split responsibilities before adding lines.
- Lint still reports one warning for TanStack Table/React Compiler compatibility. It is not a Todo 7 blocker because lint exits 0 and no lint errors are present.

