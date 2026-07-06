# Final Verification F3 Gate Review

## recommendation

REJECT

## blockers

1. Fresh full-flow browser QA failed.
   - Command: `npx.cmd playwright test tests/e2e/full-flow.spec.ts --project=chromium --reporter=line`
   - Server: `npm.cmd run start -- --hostname 127.0.0.1 --port 3000`
   - Result: exit 1.
   - Failure: `tests/e2e/full-flow.spec.ts:62`, expected 2 transaction table body rows and received 3.

2. The failed fresh run did not cover all F3 manual-QA requirements.
   - The run reached upload preview/import, duplicate tax preview, bank upload/import, and the start of the tax table check.
   - It did not freshly reach the bank table display, single bank tag edit, bulk tag edit, reload persistence, DB assertion, or 1280px tag screenshot.
   - The 768px and 1280px screenshots are stale relative to this F3 rerun because the test failed before those capture points.

3. Fixture cleanup is incomplete.
   - After `scripts/qa/full-flow.ts cleanup`, `scripts/qa/print-db-summary.ts` still reported `upload_batches=2`, `tax_invoices=1`, `bank_transactions=1`, `transaction_annotations=0`.
   - Direct DB probe identified those rows as leftover `schema-test.xlsx` and `bank-schema-test.xlsx` fixture batches.
   - This violates the user's cleanup criterion and contaminates user-visible transaction table state.

4. Direct slop/overfit pass found unresolved QA-test slop.
   - `tests/e2e/full-flow.spec.ts` drives a real browser and DB, so it is not tautological.
   - However, the table assertion is overfit to an empty global DB and the cleanup helper only removes `sample-tax.xlsx` / `sample-bank.xlsx` batches.
   - The result is false confidence under the earlier clean run and a real failure under a dirty-but-plausible local QA database.

## originalIntent

Final Verification F3 for `.omo/plans/bp-excel-upload-annotations.md`: perform a real manual QA audit for the Excel upload/table/tag slice, preferably by rerunning the Playwright full-flow spec against a browser, inspecting Task 8 screenshots, and confirming cleanup of server, preview artifacts, and fixtures.

## desiredOutcome

The user should receive confirmation that the current workspace can execute the full upload preview/import flow, duplicate import prevention, tax/bank table display, single tag edit, bulk tag edit, and responsive 375/768/1280 screenshots in a clean browser-backed run, with no lingering server, preview, or fixture artifacts afterward.

## userOutcomeReview

The desired user-visible outcome is not confirmed. Existing Task 8 artifacts show a prior successful run and nonblank screenshots, but the fresh F3 rerun failed in the browser due to leftover fixture data appearing in the tax table. Since the run stopped before the tag-edit and desktop screenshot steps, the current F3 evidence does not prove the full requested journey on the current workspace state.

Final cleanup state is partially clean: there is no port 3000 listener, no `.data/upload-previews`, and no generated `test-results` directory. The local database is not clean because earlier fixture batches remain and are visible to the application.

## checked artifact paths

- `.omo/plans/bp-excel-upload-annotations.md`
- `.omo/evidence/final-manual-qa.txt`
- `.omo/evidence/task-8-full-flow.txt`
- `.omo/evidence/task-8-playwright.txt`
- `.omo/evidence/task-8-full-flow-db.txt`
- `.omo/evidence/task-8-design-token-check.txt`
- `.omo/evidence/task-8-code-review.md`
- `.omo/evidence/task-8-gate-review.md`
- `.omo/evidence/task-8-reverify-gate-review.md`
- `.omo/evidence/task-8-upload-375.png`
- `.omo/evidence/task-8-table-768.png`
- `.omo/evidence/task-8-tags-1280.png`
- `tests/e2e/full-flow.spec.ts`
- `scripts/qa/full-flow.ts`
- `playwright.config.ts`
- `package.json`
- `.data`
- `test-results` (removed after reading failed-run context)

## exact evidence gaps

- No fresh passing F3 Playwright full-flow run.
- No fresh 768px table screenshot from this rerun.
- No fresh 1280px tag screenshot from this rerun.
- No fresh bank table, single tag edit, bulk tag edit, reload persistence, or DB assertion from this rerun.
- No clean local DB fixture state; `schema-test.xlsx` and `bank-schema-test.xlsx` fixture data remain.
- The full-flow cleanup script does not remove all local QA fixture batches and therefore cannot guarantee a clean user-visible transaction table.

## skill coverage

`omo:remove-ai-slops`, `omo:programming`, and `omo:visual-qa` were loaded/consulted before this decision. The Task 8 code-review artifact explicitly covers programming and remove-ai-slops criteria, but this final direct pass found unresolved overfit/cleanup slop in the F3 full-flow QA path. Per the gate criteria, report coverage does not replace direct verification.
