# Task 4 Blocker Fix Code Review

Scope reviewed:
- `src/features/uploads/upload-schemas.ts`
- `tests/api/uploads.test.ts`
- `tests/api/upload-test-helpers.ts`
- `scripts/qa/upload-preview-confirm.ts`

Programming coverage:
- Loaded `omo:programming` and TypeScript reference guidance before editing.
- Boundary parsing: `confirmRequestSchema` is now strict at the Zod API boundary, so confirm accepts only `previewId`.
- TDD evidence: `.omo/evidence/task-4-red-strict-bank.txt` failed before the production fix with HTTP 200 instead of expected HTTP 400 for `{ previewId, rows }`.
- Tests added:
  - Confirm rejects client-supplied `rows` and imports no tax rows or upload batches.
  - Bank transaction preview, confirm import, duplicate re-upload, raw row count, and batch count.
- Escape hatch scan: `.omo/evidence/task-4-escape-scan.txt` found no `as any`, `@ts-ignore`, `@ts-expect-error`, explicit `any`, non-null assertions, `.only`, or `.skip`.
- Typecheck: `.omo/evidence/task-4-typecheck.txt` passed with `tsc --noEmit`.
- Lint: `.omo/evidence/task-4-lint.txt` passed with `eslint .`.

Remove-ai-slops / overfit coverage:
- Loaded `omo:remove-ai-slops` before actions and scoped review to the allowed Todo 4 files.
- Behavior lock came first: new failing strict-confirm regression was captured before changing schema strictness.
- Deletion ladder: no whole unit was dead or replaceable by platform/stdlib code inside the allowed scope.
- Slop categories reviewed:
  - Obvious comments: new comments are Given/When/Then test markers required by active test discipline.
  - Over-defensive code: no duplicate validation was added; strictness stays at the request boundary.
  - Excessive complexity: no nested or broad control-flow change added.
  - Needless abstraction: one small `bankWorkbook` test helper mirrors existing `taxWorkbook`; `confirmPreviewBody` is required to drive the malformed boundary body.
  - Boundary violations: tests continue to drive the route handlers/API surface.
  - Dead code: no unused helper remains; both new helpers are used in `tests/api/uploads.test.ts`.
  - Duplication: bank test follows the tax scenario shape intentionally to cover the second parser/import branch.
  - Performance equivalences: none attempted.
  - Missing tests: fixed for strict confirm and bank upload path.
  - Oversized modules: `.omo/evidence/task-4-loc-review.txt` shows all reviewed files below 250 pure LOC. `tests/api/uploads.test.ts` is 220 pure LOC, a warning-band file but not a defect; splitting tests is deferred because the task is a narrow blocker fix.
- Overfit check: assertions target API statuses, response counts, persisted raw row counts, and batch counts rather than implementation-only details.

Quality gates:
- Regression tests: PASS, `.omo/evidence/task-4-uploads-test.txt`, 8 tests passed.
- Typecheck: PASS, `.omo/evidence/task-4-typecheck.txt`.
- Lint: PASS, `.omo/evidence/task-4-lint.txt`.
- Static/security scan: N/A, no project security scanner configured for this Todo 4 path.

Remaining risks:
- `tests/api/uploads.test.ts` is in the 200-250 pure LOC warning band at 220 pure LOC. No split was performed because it would broaden the blocker-only scope.
