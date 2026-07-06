# bp-excel-upload-annotations - Work Plan

## TL;DR (For humans)

**What you'll get:** The approved first slice of the PRD, not the full MVP: a responsive web app where you can upload tax invoice and bank transaction `.xlsx` Excel workbooks, preview new/duplicate/error rows, import confirmed data into a local database, browse the imported records in web tables, and add/edit tags without modifying raw uploaded data.

**Why this approach:** Next.js with TypeScript is the right first foundation because it handles responsive web UI now and can later add chart-heavy dashboards as React client components without changing the backend shape. SQLite/Prisma keeps the first local database simple while preserving typed migrations and a future path to a server database.

**What it will NOT do:** It will not build dashboards or charts in this first slice. It will not edit original uploaded transaction fields. It will not implement full authentication, forecast, automatic classification, master data, matching, broader annotation-field editing, or allocation workflows.

**Effort:** Large
**Risk:** Medium - the main risk is Excel column variation and preserving raw-data immutability while still making annotation edits feel fast.
**Decisions to sanity-check:** No chart package is installed yet; chart readiness comes from the Next.js/React architecture and reusable data boundaries. Tags are the only editable annotation field in this first slice. Other PRD annotation fields are deferred.

Your next move: start execution with `$start-work`, or ask for a high-accuracy plan review first. Full execution detail follows below.

---

> TL;DR (machine): Large/Medium plan for a Next.js + Prisma SQLite app that implements Excel upload preview/import, dedupe, raw read-only transaction tables, tag annotations, audit logs, responsive DESIGN.md UI, and chart-ready architecture without building charts yet.

## Scope
This plan deliberately implements the first staged slice requested by the user, not the full PRD MVP. The PRD remains the long-term source of truth, but dashboards, forecast, master data, classification, allocation, matching, production roles, and non-tag annotation editing are deferred.

### Must have
- Root Next.js App Router TypeScript app with npm scripts for dev, build, lint, typecheck, unit tests, Playwright tests, Prisma migration/generate/seed, and a full verify command.
- CSS token system derived from `DESIGN.md`: Canvas Cream `#F3F0EE`, Ink Black `#141413`, Sofia Sans fallback, 8px spacing scale, 20px/40px/999px radius rules, pill inputs/buttons, and responsive breakpoints at 375/768/1280 px.
- SQLite database via Prisma with tables for `organizations`, `upload_batches`, `tax_invoices`, `bank_transactions`, `transaction_annotations`, and `annotation_audit_logs`.
- Seed data for organizations `바이오피아` and `바이오로지스`.
- Excel parser for tax invoice files that reads all sheets, maps required columns, calculates row_hash from PRD fields, validates row-level errors, and returns normalized preview rows.
- Excel parser for bank transaction files that reads the integrated transaction sheet, maps required columns, calculates row_hash from PRD fields, validates row-level errors, and returns normalized preview rows.
- Upload Center page where a local editor chooses organization and source type, uploads an `.xlsx` file, sees new/duplicate/error counts and preview rows, confirms import, and sees upload batch history.
- Confirm import API that imports only valid non-duplicate rows inside a DB transaction and records `upload_batches` counts.
- Tax invoice and bank transaction table pages or tabs with raw columns read-only, annotation columns visually separated, sorting/search/filter basics, and pagination.
- Tag annotation editing for a single row and selected-row bulk tag application, persisted in `transaction_annotations.tags` and logged in `annotation_audit_logs`.
- `transaction_annotations.tags` stored as JSON text array in SQLite, normalized as trimmed unique strings preserving first-seen order.
- Schema/service names may include broader PRD annotation fields when needed for future compatibility, but the UI/API editing surface in this slice must expose tags only.
- Real browser QA proving upload, import, duplicate prevention, table display, raw read-only behavior, tag edit, bulk tag edit, and responsive layout.
- Chart-ready structure: keep data access in reusable server-side query/service modules and isolate interactive widgets as client components so future Recharts/ECharts dashboards can be added without a rewrite.

### Must NOT have (guardrails, anti-slop, scope boundaries)
- Do not build charts or dashboard KPI views in this first slice.
- Do not install a charting dependency until a chart is actually implemented.
- Do not implement production login, roles, or sessions; use a fixed `local-editor` actor for upload and annotation audit fields.
- Do not implement UI/API editing for business segment, category, `cashflow_class`, intercompany flags, consolidation flags, counterparty master matching, or business-number override in this first slice.
- Do not allow UI or API mutation of raw fields in `tax_invoices` or `bank_transactions` after import.
- Do not silently skip invalid Excel rows during confirm; any invalid row disables confirm and the user must upload a corrected workbook.
- Do not trust client-posted normalized rows for confirm; confirm must use a server-side preview artifact keyed by `previewId`.
- Do not use Streamlit, spreadsheet-like local-only storage, browser localStorage as the database, or an in-memory-only persistence layer.
- Do not introduce Tailwind unless the executor first updates the plan; default is CSS variables/CSS Modules.
- Do not use raw hex colors or arbitrary spacing in UI code except where defined as CSS tokens traceable to `DESIGN.md`.
- Do not use emoji icons; use `lucide-react` or accessible text.

### Owner Decisions Already Resolved
- Narrow first slice vs full PRD MVP: the user explicitly asked to proceed gradually and first implement Excel upload, database creation, web database tables, and tag add/edit.
- Tags-only editing: the user named `태그` as the first editable additional information. Other annotation fields remain future work.
- No dashboard/charts now: the user asked for the upload/table/tag slice first; the app remains chart-ready without installing chart packages.
- No production auth/roles now: this is a local-first implementation slice. Use `local-editor` for audit metadata and defer PRD roles.
- No master data, classification, allocation, forecast, or matching now: these are outside this slice and must not be pulled in during execution.
- No real sample workbook requirement before implementation: generated sample workbooks and explicit header aliases define the first parser contract. Real workbook-specific mapping changes are a later refinement unless provided before execution and consistent with this scope.
- Legacy `.xls` support is deferred/unsupported in this slice because the security-approved parser path is ExcelJS-based `.xlsx` handling only. Do not restore `.xls` support with the vulnerable `xlsx`/SheetJS package.

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: TDD for parsers, row_hash, schema-facing services, route handlers, and annotation update behavior; browser tests after UI implementation.
- Failing-first rule: for every behavior-changing todo, write or adjust the relevant unit/API/Playwright test first, capture the RED evidence path named in that todo, then implement until GREEN.
- Unit/integration framework: Vitest with temporary SQLite test database and programmatic ExcelJS workbook fixtures.
- Browser framework: Playwright Chromium against the running Next.js app.
- Design/visual checks: Playwright screenshots at 375, 768, and 1280 px for Upload Center and transaction table/tag flows; compare manually within evidence and fail on overlap/clipping/token drift.
- API/DB evidence: `curl -i` for route handlers where useful plus Prisma queries or test assertions showing row counts, duplicate prevention, and audit records.
- Required command before completion: `npm run verify`, then `npm run build`, then Playwright E2E and responsive screenshot commands against production or production-equivalent app.
- Windows command rule: run multi-command QA invocations through Git Bash, or split them into one command per step in PowerShell. Do not depend on PowerShell 5.1 supporting `&&`.
- Evidence paths: `.omo/evidence/task-<N>-bp-excel-upload-annotations.*` and `.omo/evidence/final-bp-excel-upload-annotations.*`.

## Execution strategy
### Parallel execution waves
> Target 5-8 todos per wave. Fewer than 3 (except the final) means you under-split.
- Wave 1: Foundation, database schema, and parser contracts. These are mostly independent after package setup.
- Wave 2: Upload API/backend, upload UI, and table/query API. Backend API depends on schema/parser; UI depends on foundation and may proceed with mocked fixtures until APIs land.
- Wave 3: Tag annotation editing, bulk edit, integrated browser QA, and chart-readiness cleanup.
- Wave 4: Final verification, design/performance/audit review, and handoff.

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1 | none | 2, 5, 6, 8 | none |
| 2 | 1 | 3, 4, 6, 7 | 5 |
| 3 | 1, 2 | 4 | 5 |
| 4 | 2, 3 | 5, 6, 7, 8 | none |
| 5 | 1, 4 for live wiring | 8 | 6 after route contracts |
| 6 | 1, 2, 4 for live data | 7, 8 | 5 |
| 7 | 2, 4, 6 | 8 | none |
| 8 | 5, 6, 7 | final verification | none |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->
- [x] 1. Bootstrap the Next.js app, design tokens, and toolchain.
  What to do / Must NOT do: Create a root Next.js App Router TypeScript app in the existing repo without deleting `prd.md`, `DESIGN.md`, `.omo/`, `.codegraph/`, or `.git`. Add `package.json`, `tsconfig.json`, Next config, ESLint config, Vitest config, Playwright config, `.gitignore`, `src/app/layout.tsx`, `src/app/page.tsx`, global CSS tokens, and a small shell of navigation for Upload Center and Transactions. Add npm scripts for `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `verify`, `db:migrate`, `db:generate`, `db:seed`, and `db:reset`. `.gitignore` must exclude `.env`, `.data/`, local SQLite files, `node_modules/`, `.next/`, Playwright reports, and generated test artifacts outside `.omo/evidence`. Use CSS variables/CSS Modules and tokens derived from `DESIGN.md`; do not introduce Tailwind. Install runtime dependencies `next`, `react`, `react-dom`, `@prisma/client`, `@prisma/adapter-better-sqlite3`, `better-sqlite3`, `exceljs`, `zod`, `@tanstack/react-table`, `lucide-react`, `clsx`, `date-fns`; dev dependencies `typescript`, `eslint`, `eslint-config-next`, `prisma`, `vitest`, `@vitest/coverage-v8`, `tsx`, `@playwright/test`. React grab/doctor/scan tooling is non-blocking for this first slice: attempt only if it runs non-interactively and never let it fail the bootstrap acceptance criteria.
  Parallelization: Wave 1 | Blocked by: none | Blocks: 2, 5, 6, 8
  References (executor has NO interview context - be exhaustive): `DESIGN.md:21`, `DESIGN.md:57`, `DESIGN.md:92`, `DESIGN.md:177`, `DESIGN.md:230`, `DESIGN.md:283`, `DESIGN.md:306`; frontend design gate requires reading `DESIGN.md` before UI work; Context7 `/vercel/next.js` confirms App Router full-stack structure and server mutation surfaces.
  Acceptance criteria (agent-executable): `npm run typecheck`, `npm run lint`, and `npm run test -- --run` all exit 0; `npm run dev` serves the shell page; grep confirms UI CSS token values are centralized and no raw `#F3F0EE`, `#141413`, `#CF4500`, `#F37338` usages exist outside token definitions.
  QA scenarios (name the exact tool + invocation): Happy: `npx playwright test tests/e2e/app-shell.spec.ts --project=chromium --reporter=line` opens `/` and asserts navigation links, Korean app title text, and DESIGN.md background token are visible; Evidence `.omo/evidence/task-1-app-shell.txt` plus `.omo/evidence/task-1-app-shell-1280.png`. Failure: `npx playwright test tests/e2e/not-found.spec.ts --project=chromium --reporter=line` asserts `/missing-route` renders the app's 404/not-found state and does not show primary navigation as an active route; Evidence `.omo/evidence/task-1-not-found.txt`.
  Commit: Draft | `chore(app): bootstrap Next.js foundation`

- [x] 2. Implement Prisma SQLite schema, migrations, seed data, and DB helpers.
  What to do / Must NOT do: Add `prisma/schema.prisma`, `.env.example`, generated-client setup, `src/lib/db/prisma.ts`, seed script, and typed repository helpers. Models must include `Organization`, `UploadBatch`, `TaxInvoice`, `BankTransaction`, `TransactionAnnotation`, and `AnnotationAuditLog`. Add unique constraints for `(organizationId, rowHash)` on each raw transaction table and `(sourceType, sourceId)` on annotations. Seed `바이오피아` and `바이오로지스`. Raw transaction tables must not expose update helpers for raw fields; only insert/list/query helpers. Use fixed local actor default only in service layer, not in schema names.
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 3, 4, 6, 7
  References (executor has NO interview context - be exhaustive): `prd.md:1269`, `prd.md:1292`, `prd.md:1315`, `prd.md:1338`, `prd.md:1364`, `prd.md:1444`, `prd.md:2123`, `prd.md:2160`; Context7 `/prisma/web` confirms SQLite `DATABASE_URL="file:./dev.db"`, migrations, and generated client flow.
  Acceptance criteria (agent-executable): `npx prisma migrate dev --name init`, `npx prisma generate`, `npm run db:seed`, and `npm run test -- tests/db/schema.test.ts --run` all exit 0; test DB contains exactly two seeded organizations and rejects duplicate imported row hashes.
  QA scenarios (name the exact tool + invocation): Happy: run `npm run db:reset`, then `npm run db:seed`, then `npx tsx scripts/qa/print-db-summary.ts`; the final command prints organizations and empty upload/transaction counts; Evidence `.omo/evidence/task-2-db-summary.txt`. Failure: `npm run test -- tests/db/raw-readonly.test.ts --run` first proves no raw update service exists and then passes after the repository exposes only annotation update functions; Evidence `.omo/evidence/task-2-raw-readonly.txt`.
  Commit: Draft | `feat(db): add upload and annotation schema`

- [x] 3. Build Excel parsing, validation, and row_hash contracts.
  What to do / Must NOT do: Add `src/features/uploads/parse-tax-invoices.ts`, `parse-bank-transactions.ts`, shared column alias/money/date normalization helpers, row_hash helpers, and unit tests that generate `.xlsx` workbooks in memory. Tax parser reads every sheet; bank parser reads a sheet named exactly `통합 거래내역` when present and otherwise fails with a clear error. Required tax header aliases are `작성일자|write_date`, `발급일자|issue_date`, `매출/매입 유형|매출매입|invoice_direction`, `거래처명|counterparty_name`, `거래처 사업자번호|사업자번호|business_number`, `대표 품목|품목명|item_name`, `공급가액|supply_amount`, `세액|vat_amount`, `합계금액|total_amount`. Required bank header aliases are `거래일시|transaction_at`, `은행명|은행|bank_name`, `계좌번호|account_number`, `계좌 별칭|계좌명|account_alias`, `입금액|deposit_amount`, `출금액|withdrawal_amount`, `거래후잔액|balance_after`, `적요|summary`, `거래유형|transaction_type`. Row_hash must use normalized values from PRD duplicate fields. Invalid rows must carry row number, field, and reason. Do not import any row here; this layer is pure parsing/normalization.
  Parallelization: Wave 1 | Blocked by: 1, 2 | Blocks: 4
  References (executor has NO interview context - be exhaustive): `prd.md:689`, `prd.md:701`, `prd.md:716`, `prd.md:1338`, `prd.md:1364`, `prd.md:1637`, `prd.md:1668`.
  Acceptance criteria (agent-executable): `npm run test -- tests/uploads/parsers.test.ts --run` exits 0 and covers tax all-sheet parsing, bank named-sheet parsing, duplicate row_hash stability, date/money normalization, missing required column errors, and row-level validation errors.
  QA scenarios (name the exact tool + invocation): Happy: run `npx tsx scripts/qa/make-sample-workbooks.ts .omo/evidence`, then `npx tsx scripts/qa/parse-sample-workbooks.ts .omo/evidence/sample-tax.xlsx .omo/evidence/sample-bank.xlsx`; parser prints normalized row counts and hashes; Evidence `.omo/evidence/task-3-parser-happy.txt`. Failure: `npx tsx scripts/qa/parse-sample-workbooks.ts .omo/evidence/bad-bank-missing-sheet.xlsx` exits nonzero with the missing integrated sheet error; Evidence `.omo/evidence/task-3-parser-failure.txt`.
  Commit: Draft | `feat(upload): parse Excel rows with duplicate hashes`

- [x] 4. Implement upload preview, confirm import, dedupe, and batch-history APIs.
  What to do / Must NOT do: Add route handlers under `src/app/api/uploads/preview/route.ts`, `src/app/api/uploads/confirm/route.ts`, and `src/app/api/uploads/batches/route.ts`. Preview accepts multipart form data with `organizationId`, `sourceType`, and an `.xlsx` Excel workbook; rejects non-`.xlsx` uploads with a clear 400 response; parses file; compares row hashes with DB; stores normalized preview payload server-side under `.data/upload-previews/<previewId>.json`; returns counts, preview rows, and row errors. Preview artifacts have default TTL 30 minutes and test override `PREVIEW_TTL_MS`. Confirm accepts `previewId`, rejects with a clear 400-style response when any preview row has validation errors, imports only valid new rows in a Prisma transaction when error count is zero, records `upload_batches`, and deletes/marks consumed preview artifacts after success. A second confirm for the same consumed `previewId` must return HTTP 409 Conflict and create no duplicate rows. Duplicate rows must never create duplicate raw records. Do not accept normalized row arrays from the client.
  Parallelization: Wave 2 | Blocked by: 2, 3 | Blocks: 5, 6, 7, 8
  References (executor has NO interview context - be exhaustive): `prd.md:654`, `prd.md:673`, `prd.md:701`, `prd.md:1315`, `prd.md:1637`, `prd.md:1668`, `prd.md:2123`; Context7 `/vercel/next.js` for App Router server mutation/route-handler patterns.
  Acceptance criteria (agent-executable): `npm run test -- tests/api/uploads.test.ts --run` exits 0 and proves preview counts, confirm import, duplicate re-upload prevention, invalid-row confirm rejection, batch count persistence, previewId rejection after expiry/missing file, and concurrent/double confirm safety with no duplicate rows.
  QA scenarios (name the exact tool + invocation): Happy: start app with `npm run dev -- --hostname 127.0.0.1 --port 3000`, then run `npx tsx scripts/qa/upload-preview-confirm.ts --base-url http://127.0.0.1:3000 --source tax_invoice --file .omo/evidence/sample-tax.xlsx`; script prints HTTP status, counts, imported rows, and batch id; Evidence `.omo/evidence/task-4-upload-happy.txt`. Failure: run the same command a second time and assert `insertedRows=0` and `duplicateRows>0`; Evidence `.omo/evidence/task-4-upload-duplicate.txt`.
  Commit: Draft | `feat(upload): add preview and confirm APIs`

- [x] 5. Build the responsive Upload Center UI.
  What to do / Must NOT do: Add Upload Center page at `src/app/uploads/page.tsx` plus component modules for organization/source selectors, `.xlsx` file picker, preview count summary, preview table, confirm button, error rows, and batch history. Follow DESIGN.md: warm cream background, lifted cream surfaces only where needed, Ink Black pill primary button, outlined secondary buttons, pill inputs/selects, 44px+ touch targets, no generic dashboard card grid, no nested cards, no orange primary CTA. Upload UI must disable confirm when no valid new rows exist or while import is pending. The page must be usable at 375 px width.
  Parallelization: Wave 2 | Blocked by: 1 and 4 for live wiring | Blocks: 8
  References (executor has NO interview context - be exhaustive): `prd.md:654`, `prd.md:662`, `prd.md:673`, `prd.md:689`, `prd.md:701`, `prd.md:2148`; `DESIGN.md:21`, `DESIGN.md:57`, `DESIGN.md:92`, `DESIGN.md:177`, `DESIGN.md:230`, `DESIGN.md:251`, `DESIGN.md:281`, `DESIGN.md:306`, `DESIGN.md:332`; frontend design gate requires real browser visual QA.
  Acceptance criteria (agent-executable): `npx playwright test tests/e2e/upload-center.spec.ts --project=chromium --reporter=line` exits 0 and proves selection/upload/preview/confirm/batch-history flow for tax and bank sample workbooks.
  QA scenarios (name the exact tool + invocation): Happy: `npx playwright test tests/e2e/upload-center.spec.ts --project=chromium --reporter=line` against a running app captures screenshots after preview and after import at 375/768/1280 px; Evidence `.omo/evidence/task-5-upload-center.txt`, `.omo/evidence/task-5-upload-375.png`, `.omo/evidence/task-5-upload-768.png`, `.omo/evidence/task-5-upload-1280.png`. Failure: same test uploads `.omo/evidence/bad-bank-missing-sheet.xlsx` and asserts visible error text and disabled confirm; Evidence `.omo/evidence/task-5-upload-error.png`.
  Commit: Draft | `feat(ui): add upload center flow`

- [x] 6. Build transaction table APIs and UI with raw read-only fields.
  What to do / Must NOT do: Add server query services and route handlers for paged tax invoice and bank transaction reads. Add table UI at `src/app/transactions/page.tsx` with source-type tabs, search/filter controls, raw columns, annotation columns, sorting, pagination, row selection, and clear visual separation between raw and annotation data. Use TanStack Table headlessly; do not import a pre-styled grid library. Raw cells must render as plain read-only text, not inputs/contenteditable. Keep data fetching reusable so later chart endpoints can share the same repository/query layer.
  Parallelization: Wave 2 | Blocked by: 1, 2, 4 for live data | Blocks: 7, 8
  References (executor has NO interview context - be exhaustive): `prd.md:731`, `prd.md:759`, `prd.md:790`, `prd.md:804`, `prd.md:834`, `prd.md:868`, `prd.md:1699`, `prd.md:2148`; Context7 `/tanstack/table` confirms sorting/filtering/pagination/selection/editing APIs and server-owned state.
  Acceptance criteria (agent-executable): `npm run test -- tests/api/transactions.test.ts --run` and `npx playwright test tests/e2e/transactions-table.spec.ts --project=chromium --reporter=line` exit 0. Tests prove imported tax/bank rows appear, raw columns are not editable controls, filtering/search returns expected rows, row selection works, and pagination/sorting controls do not break layout.
  QA scenarios (name the exact tool + invocation): Happy: `npx playwright test tests/e2e/transactions-table.spec.ts --project=chromium --reporter=line` imports fixture rows then opens `/transactions`, switches source tabs, filters by counterparty/summary, and captures table screenshots; Evidence `.omo/evidence/task-6-table.txt`, `.omo/evidence/task-6-table-1280.png`. Failure: Playwright attempts to locate input/contenteditable controls inside raw amount/date cells and asserts none exist; Evidence `.omo/evidence/task-6-raw-readonly.txt`.
  Commit: Draft | `feat(transactions): add read-only transaction tables`

- [x] 7. Implement tag annotation editing, bulk tag application, and audit history.
  What to do / Must NOT do: Add annotation upsert service, API route for one-row tag updates, API route or server action for selected-row bulk tag updates, audit log creation with before/after values, and UI controls for tag chips/editor. Store tags in Prisma/SQLite as JSON text containing a string array. Normalize tags by trimming whitespace, removing empty strings, deduplicating while preserving first-seen order, accepting Korean text, and serializing/deserializing only through typed helper functions. Tags should support comma or Enter entry and empty-state clearing. Tag updates must only write `transaction_annotations` and `annotation_audit_logs`; raw tax/bank tables must remain unchanged. Bulk update must apply to selected rows from the currently visible source type only unless the UI explicitly selects both.
  Parallelization: Wave 3 | Blocked by: 2, 4, 6 | Blocks: 8
  References (executor has NO interview context - be exhaustive): `prd.md:416`, `prd.md:443`, `prd.md:445`, `prd.md:775`, `prd.md:850`, `prd.md:1444`, `prd.md:1725`, `prd.md:1740`, `prd.md:2123`, `prd.md:2160`.
  Acceptance criteria (agent-executable): `npm run test -- tests/api/annotations.test.ts --run` exits 0 and proves single tag update, bulk tag update, audit log before/after capture, duplicate tag normalization, Korean tag persistence, and raw table immutability.
  QA scenarios (name the exact tool + invocation): Happy: `npx playwright test tests/e2e/tag-annotations.spec.ts --project=chromium --reporter=line` opens `/transactions`, adds tags to one bank row, selects multiple rows, applies a bulk tag, reloads, and asserts tags persist; Evidence `.omo/evidence/task-7-tags.txt`, `.omo/evidence/task-7-tags-1280.png`. Failure: same test intercepts DB summary via `npx tsx scripts/qa/print-annotation-audit.ts` and asserts raw row `updated_at`/raw columns did not change while audit records were created; Evidence `.omo/evidence/task-7-raw-unchanged.txt`.
  Commit: Draft | `feat(annotations): edit transaction tags`

- [x] 8. Run integrated QA, responsive visual QA, performance/design checks, and chart-readiness cleanup.
  What to do / Must NOT do: Add or update `scripts/qa/full-flow.ts`, `scripts/qa/check-design-tokens.mjs`, Playwright E2E specs, visual screenshot capture, README run instructions, and final architecture notes. Verify no chart package was installed, but add a short "Future dashboard/chart path" note in README explaining that future charts should use isolated client components fed by server query modules. Run production build and serve for browser QA where possible. Check CSS for token drift and UI for text overflow/overlap at 375/768/1280. Do not weaken UI or hide functionality for performance.
  Parallelization: Wave 4 | Blocked by: 5, 6, 7 | Blocks: final verification
  References (executor has NO interview context - be exhaustive): `prd.md:2140`, `prd.md:2148`, `prd.md:2175`, `prd.md:2200`, `DESIGN.md:306`, frontend perfection rules for real-browser audit and design-system compliance, Context7 `/vercel/next.js`, Context7 `/tanstack/table`.
  Acceptance criteria (agent-executable): `npm run verify`, `npm run build`, `npx playwright test --project=chromium --reporter=line`, and `node scripts/qa/check-design-tokens.mjs` all exit 0. Evidence shows full upload/import/table/tag flow and screenshots for both source types at three breakpoints.
  QA scenarios (name the exact tool + invocation): Happy: `npm run start -- --hostname 127.0.0.1 --port 3000` then `npx playwright test tests/e2e/full-flow.spec.ts --project=chromium --reporter=line` captures full user journey and screenshots; Evidence `.omo/evidence/task-8-full-flow.txt`, `.omo/evidence/task-8-upload-375.png`, `.omo/evidence/task-8-table-768.png`, `.omo/evidence/task-8-tags-1280.png`. Failure: `node scripts/qa/check-design-tokens.mjs` deliberately fails if raw hex colors, non-token spacing, or installed chart packages are detected; Evidence `.omo/evidence/task-8-design-token-check.txt`.
  Commit: Draft | `test(qa): verify upload table annotation flow`

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results in the implementation handoff.
- [x] F1. Plan compliance audit: the agent reads `.omo/plans/bp-excel-upload-annotations.md`, checks every Must Have/Must NOT Have against the implementation, and records a pass/fail checklist. Evidence `.omo/evidence/final-plan-compliance.txt`.
- [x] F2. Code quality review: run `npm run lint`, `npm run typecheck`, `npm run test -- --run`, `npm run build`, and inspect changed files for raw mutation leaks, `as any`, `@ts-ignore`, skipped tests, or oversized modules. Evidence `.omo/evidence/final-code-quality.txt`.
- [x] F3. Real manual QA: run the app and execute Playwright full-flow specs against the browser, including upload preview/import, duplicate import, tax/bank table display, single tag edit, bulk tag edit, and screenshots at 375/768/1280 px. Evidence `.omo/evidence/final-manual-qa.txt` plus screenshots.
- [x] F4. Scope fidelity: verify no chart/dashboard/auth/forecast/classification/master-data/matching features were added, no non-tag annotation editing surface was added, and raw transaction fields remain read-only. Evidence `.omo/evidence/final-scope-fidelity.txt`.

## Commit strategy
- Do not create real git commits unless the user explicitly authorizes commits during execution.
- Use the Conventional Commit subjects listed in each todo as draft commit messages.
- Do not commit `.env`, local SQLite database files, generated preview payloads, Playwright reports, screenshots outside `.omo/evidence`, or `node_modules`.
- If the user later authorizes commits, commit after each todo only when tests for that todo are green and the worktree contains only that logical unit; include final footer `Plan: .omo/plans/bp-excel-upload-annotations.md` in the last implementation commit.

## Success criteria
- User can upload 바이오피아/바이오로지스 tax invoice `.xlsx` Excel workbooks and bank transaction `.xlsx` Excel workbooks through the browser.
- Preview shows new, duplicate, and error counts before import.
- Re-uploading the same file does not create duplicate transaction rows.
- Imported tax and bank records appear in responsive web tables.
- Raw uploaded transaction fields are visibly and technically read-only.
- User can add/edit tags for one transaction and bulk-apply tags to selected rows.
- Tags are saved in `transaction_annotations`, not raw transaction tables.
- Business segment, category, `cashflow_class`, intercompany/consolidation flags, counterparty matching, master data, dashboards, forecast, and matching are not implemented in this slice.
- Every tag change creates an audit record with actor, before value, after value, and timestamp.
- UI follows `DESIGN.md` tokens and does not drift into arbitrary colors, type, spacing, or generic card-heavy dashboard styling.
- The app builds, lints, typechecks, and passes unit/integration/browser tests.
- Browser evidence proves the flow at 375, 768, and 1280 px.
- No charts are built in this slice, but the app structure leaves future dashboards straightforward through React client chart components fed by reusable server query modules.
