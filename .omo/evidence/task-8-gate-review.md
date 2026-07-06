# Task 8 Gate Review

## recommendation

REJECT

## originalIntent

Verify Todo 8 only for `.omo/plans/bp-excel-upload-annotations.md`: integrated QA, responsive visual QA, design-token and chart-readiness checks, README run instructions, final architecture notes, cleanup, and scope-fidelity for the Excel upload/table/tag slice.

## desiredOutcome

The user should be able to trust that Task 8 is complete: `npm run verify`, production build, Playwright, full-flow DB assertions, responsive screenshots, design-token checks, README instructions, no charts/dashboard/auth/forecast/classification/master-data/matching/non-tag editing scope drift, and post-QA cleanup are all evidenced and independently supported.

## userOutcomeReview

The main upload/import/table/tag behavior is supported by artifacts: `.omo/evidence/task-8-verify.txt`, `.omo/evidence/task-8-build.txt`, `.omo/evidence/task-8-playwright.txt`, `.omo/evidence/task-8-full-flow.txt`, and `.omo/evidence/task-8-full-flow-db.txt` all report passing gates. The README includes run instructions and a Future Dashboard/Chart Path note.

However, the shipped evidence does not fully satisfy the user's requested outcome. Todo 8 is still unchecked in the plan, there is no Task 8 done-claim artifact, no standalone code-review artifact exists for Task 8, and the design-token checker's chart-package claim is unsupported because `chart.js` is actually installed in the current workspace through Prisma Studio.

## blockers

1. **Chart-package criterion is not satisfied.**
   - Direct command run during this review: `npm.cmd ls chart.js`.
   - Result: `chart.js@4.5.1` is installed at `node_modules/chart.js` via `prisma@7.8.0 -> @prisma/studio-core@0.27.3`.
   - `npm.cmd explain chart.js` confirms the same path.
   - `package-lock.json` includes `node_modules/chart.js`.
   - `scripts/qa/check-design-tokens.mjs` only checks top-level `package.json` `dependencies` and `devDependencies`, so its "no chart packages are installed" output is not a meaningful installed-package check.

2. **Task 8 code-review coverage is missing.**
   - No `.omo/evidence/task-8-code-review.md` exists.
   - No `.omo/evidence/task-8-manual-qa-matrix.md` exists as a standalone artifact.
   - `.omo/evidence/task-8-evidence-ledger.md` contains manual/adversarial matrix sections, but it is not a code-review report and does not show the required programming/remove-ai-slops overfit/slop coverage.
   - Final gate policy requires rejecting when code-review report coverage is absent, missing, or unsupported.

3. **Todo state / done-claim artifact gap.**
   - `.omo/plans/bp-excel-upload-annotations.md` still shows `- [ ] 8. Run integrated QA...`.
   - No `.omo/evidence/task-8-doneclaim.txt` exists.
   - `.omo/boulder.json` still marks the work active.

## checked artifact paths

- `.omo/plans/bp-excel-upload-annotations.md`
- `.omo/boulder.json`
- `README.md`
- `package.json`
- `package-lock.json`
- `scripts/qa/check-design-tokens.mjs`
- `scripts/qa/full-flow.ts`
- `tests/e2e/full-flow.spec.ts`
- `src/app/globals.css`
- `tsconfig.json`
- `eslint.config.mjs`
- `playwright.config.ts`
- `next.config.mjs`
- `vitest.config.ts`
- `.omo/evidence/task-8-verify.txt`
- `.omo/evidence/task-8-build.txt`
- `.omo/evidence/task-8-playwright.txt`
- `.omo/evidence/task-8-full-flow.txt`
- `.omo/evidence/task-8-full-flow-db.txt`
- `.omo/evidence/task-8-design-token-check.txt`
- `.omo/evidence/task-8-cleanup.txt`
- `.omo/evidence/task-8-evidence-ledger.md`
- `.omo/evidence/task-8-upload-375.png`
- `.omo/evidence/task-8-table-768.png`
- `.omo/evidence/task-8-tags-1280.png`

## direct verification performed

- Ran `node scripts/qa/check-design-tokens.mjs`: exited 0, but the chart-package portion is incomplete because it ignores transitive installed packages.
- Ran `npm.cmd ls chart.js`: exited 0 and showed `chart.js@4.5.1` installed.
- Ran `npm.cmd ls recharts d3 echarts highcharts @nivo/core @visx/visx victory plotly.js apexcharts react-chartjs-2`: no listed packages installed.
- Ran `npm.cmd explain chart.js`: confirmed `chart.js` comes from `@prisma/studio-core`.
- Checked `node_modules/chart.js`: directory exists.
- Checked port cleanup: `NO_PORT_3000_LISTENER`.
- Checked preview cleanup: no `.data/upload-previews`; `.data` is empty.
- Checked Playwright report cleanup: no `playwright-report`; `test-results` only contains `.last-run.json`.
- Checked screenshot dimensions: `375x900`, `768x1489`, `1280x1499`.
- Visually inspected screenshots: upload/table/tags render nonblank and generally readable. The 768 table uses horizontal overflow and the rightmost table content is clipped in the static screenshot, so the screenshot proves presence but not full horizontal scroll usability.
- Scope scan found no dashboard/auth/forecast/master-data/matching pages or APIs. Annotation routes are strict tag-only payloads. Category/cashflow/memo appear as read-only annotation columns, not editing surfaces.
- Overfit/slop pass over Task 8 diff/tests/code: `full-flow.spec.ts` drives the browser and DB assertions through real UI behavior, not tautological deletion-only assertions. The unresolved slop is the misleading design-token checker claim and missing code-review coverage, not the E2E flow itself.

## exact evidence gaps

- No Task 8 code-review artifact with programming/remove-ai-slops overfit/slop coverage.
- No Task 8 done-claim artifact.
- Plan Todo 8 remains unchecked.
- Design-token checker says "no chart packages are installed" while `chart.js` is installed; it should either check package-lock/node_modules/npm tree or explicitly narrow the criterion to direct app chart dependencies and document the Prisma transitive exception.
- Static screenshot evidence does not fully prove horizontal table usability at 768 px, though Playwright did assert no text overflow candidates.

