# Task 8 Evidence Ledger

## Command Evidence

| Criterion | Scenario | Invocation | Binary observable | Artifact |
| --- | --- | --- | --- | --- |
| Full verification | Typecheck, lint, unit/integration tests, production build | `npm.cmd run verify` | exit 0; 29 Vitest tests passed; Next build completed | `.omo/evidence/task-8-verify.txt` |
| Production build | Standalone production build | `npm.cmd run build` | exit 0; Next route manifest printed | `.omo/evidence/task-8-build.txt` |
| All browser specs | Chromium E2E suite against `next start` | `npx.cmd playwright test --project=chromium --reporter=line` | exit 0; 7 Playwright tests passed | `.omo/evidence/task-8-playwright.txt` |
| Focused full flow | Production upload/import/table/tag journey | `npx.cmd playwright test tests/e2e/full-flow.spec.ts --project=chromium --reporter=line` | exit 0; 1 Playwright test passed; DB assertions written | `.omo/evidence/task-8-full-flow.txt`, `.omo/evidence/task-8-full-flow-db.txt` |
| Design tokens and charts | CSS token drift and chart package absence | `node scripts/qa/check-design-tokens.mjs` | exit 0; no chart package installed; no raw hex outside token definitions; layout spacing tokenized | `.omo/evidence/task-8-design-token-check.txt` |
| Red evidence | Initial Task 8 typecheck after adding QA scripts | `npx.cmd tsc --noEmit --pretty false` | exit 2; invalid Prisma field `createdAt` caught in `scripts/qa/full-flow.ts` | `.omo/evidence/task-8-typecheck-red.txt` |
| Cleanup | Remove Task 8 upload batches/previews | `npx.cmd tsx scripts/qa/full-flow.ts cleanup` | exit 0; no Task 8 upload batches remained after spec cleanup | `.omo/evidence/task-8-cleanup.txt` |

## Screenshot Evidence

| Breakpoint | Scenario | Observable | Artifact |
| --- | --- | --- | --- |
| 375 px | Upload Center after tax workbook preview | Preview counts 2 total / 2 new / 0 duplicate / 0 error; controls fit without overlap | `.omo/evidence/task-8-upload-375.png` |
| 768 px | Tax transaction table after import | Two filtered sample tax rows visible; raw table cells are text-only | `.omo/evidence/task-8-table-768.png` |
| 1280 px | Bank transaction tag state after single and bulk edit | Two filtered sample bank rows visible; customer row has `검토`, `urgent`, `분류완료`; vendor row has `분류완료` | `.omo/evidence/task-8-tags-1280.png` |

## Manual QA Matrix

| Flow | Verified by | Result |
| --- | --- | --- |
| Upload/import tax workbook | `tests/e2e/full-flow.spec.ts` plus screenshot | Passed |
| Duplicate tax import prevention | `tests/e2e/full-flow.spec.ts`; confirm disabled after duplicate preview | Passed |
| Upload/import bank workbook | `tests/e2e/full-flow.spec.ts` | Passed |
| Tax table display | `tests/e2e/full-flow.spec.ts` at 768 px | Passed |
| Bank table display | `tests/e2e/full-flow.spec.ts` at 1280 px | Passed |
| Raw fields read-only | `tests/e2e/full-flow.spec.ts`; raw cells contain no input/select/textarea/contenteditable | Passed |
| Single tag edit | `tests/e2e/full-flow.spec.ts`; customer row persists `검토` and `urgent` | Passed |
| Bulk tag edit | `tests/e2e/full-flow.spec.ts`; two selected bank rows persist `분류완료` | Passed |
| Responsive overflow | `assertNoTextOverflow` at 375/768/1280 plus screenshot review | Passed |
| Chart readiness | README note plus no chart package check | Passed |

## Adversarial QA Matrix

| Class | Probe | Result |
| --- | --- | --- |
| Malformed workbook | Existing upload-center spec uploads `bad-bank-missing-sheet.xlsx` | Ruled out; all Playwright passed |
| Design token failure | `check-design-tokens.mjs` fails on chart deps, raw hex drift, raw layout spacing | Ruled out; artifact passed |
| Untrusted workbook text | Existing transactions spec verifies `<script>` counterparty renders escaped and no dialog fires | Ruled out; all Playwright passed |
| Untrusted tag text | Full flow writes Korean and comma-entered tags through UI and verifies rendered chips/DB state | Ruled out |
| Stale state/cache/build artifacts | Production build rerun after spec updates; production server restarted for browser QA | Ruled out |
| Dirty worktree | `git status --short` inspected; Todo 1-7 remain uncommitted/shared; Task 8 avoided reverting them | Managed |
| Hung long commands/start server | `next start` sessions were stopped with batch termination confirmation after QA | Ruled out |
| Flaky tests/shared DB | Vitest and Playwright file execution serialized (`fileParallelism: false`, `workers: 1`) | Ruled out |
| Misleading success output | Browser assertions paired with screenshot files and DB assertion artifact | Ruled out |
| Repeated interruptions | Plan was reconciled after each failure; failed red artifacts were fixed and rerun | Ruled out |

## Review Notes

- Visual QA used fresh Playwright screenshots plus direct image inspection in this session. The Codex subagent tools referenced by the visual-qa skill were not available in the exposed tool list, so no independent oracle verdict is claimed.
- React Compiler still emits a warning for TanStack Table's `useReactTable()` incompatible-library rule during lint; it is a warning with exit 0 and predates Task 8 product behavior.
- Existing CSS files exceed 250 pure lines; Task 8 only replaced raw spacing literals with tokens and did not split product stylesheets because that would broaden scope beyond integrated QA.
