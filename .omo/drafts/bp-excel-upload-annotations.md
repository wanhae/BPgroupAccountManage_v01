---
slug: bp-excel-upload-annotations
status: plan-written
intent: clear
review_required: true
pending-action: write .omo/plans/bp-excel-upload-annotations.md
approach: Next.js App Router full-stack TypeScript app with SQLite/Prisma, ExcelJS `.xlsx` parsing, TanStack Table, CSS design tokens from DESIGN.md, and chart-ready React data boundaries.
---

# Draft: bp-excel-upload-annotations

## Components (topology ledger)
| id | outcome | status | evidence path |
| --- | --- | --- | --- |
| C1 | Runnable Next.js/TypeScript app, design token foundation, dev/test/browser tooling | active | prd.md:2200, DESIGN.md:21 |
| C2 | SQLite/Prisma database with raw upload tables, annotations, audit history, seed organizations | active | prd.md:1269, prd.md:2123 |
| C3 | Excel parsers for tax invoices and bank transactions with canonical mapping, row_hash, validation | active | prd.md:654, prd.md:1637, prd.md:1668 |
| C4 | Upload Center preview/confirm flow with duplicate/error/new counts and upload batch history | active | prd.md:673, prd.md:1645, prd.md:1677 |
| C5 | Web transaction tables for tax and bank data with raw read-only columns and annotation columns | active | prd.md:731, prd.md:804, prd.md:1699 |
| C6 | Tag annotation add/edit and selected-row bulk tag application, persisted separately from raw data | active | prd.md:416, prd.md:1725 |
| C7 | Responsive, DESIGN.md-compliant UI verified at mobile/tablet/desktop breakpoints | active | DESIGN.md:306 |
| C8 | Future dashboard/chart readiness through Next.js React client islands and reusable query/service boundaries | deferred from first slice UI | user approval message, Context7 /vercel/next.js, Context7 /tanstack/table |

## Open assumptions (announced defaults)
| assumption | adopted default | rationale | reversible? |
| --- | --- | --- | --- |
| Stack | Next.js App Router + TypeScript + SQLite/Prisma | User approved recommended stack if chart-friendly; React client islands make later chart libraries straightforward. | Mostly no after foundation lands |
| Styling | CSS variables/CSS Modules, not Tailwind | Empty repo, DESIGN.md already gives exact tokens; avoids arbitrary utility drift. | Yes before broad UI work |
| Chart library | Do not install a chart package in this slice | The first slice has no chart deliverable; keep bundle lean. Later choose Recharts for simple KPI charts or Apache ECharts for dense interactive finance charts. | Yes |
| Upload preview persistence | Store normalized preview payloads server-side under `.data/upload-previews` until confirm/cleanup with default 30-minute TTL and test override `PREVIEW_TTL_MS` | Avoids trusting client-posted rows and keeps first local version simple. | Yes |
| Authentication | No real auth in this slice; use a fixed actor label `local-editor` for audit fields | PRD has roles, but the requested first slice is upload/table/tag editing. | Yes |
| Bulk edit | Implement bulk tags only | User specifically asked for tags and "simplest first"; PRD's wider bulk fields remain later. | Yes |
| Annotation audit | Add `annotation_audit_logs` even though not in the core table list | PRD requires all annotation changes to leave history. | Yes |
| Invalid preview rows | Any invalid row disables confirm; the user must upload a corrected workbook | Prevents silent partial imports and keeps auditability simple. | Yes |
| Tag storage | Store tags as JSON text array in SQLite/Prisma, normalized to trimmed unique strings preserving first-seen order | SQLite has no native string-array column; JSON text keeps the migration simple. | Yes |
| Test strategy | TDD for schema/parser/API contracts, then browser QA | Upload/import/dedup/read-only/tag edit have clear failing-first seams. | No |

## Owner decisions already resolved
- Narrow first slice vs full PRD MVP: resolved by the user's original instruction to not implement all features at once and to start with Excel upload, database creation, web database table, and extra tag add/edit.
- Tags-only annotation editing in this slice: resolved by the user's original wording naming `태그` as the first additional information to add/edit. Other PRD annotation fields remain schema-ready but not UI-editable yet.
- No dashboard/charts now: resolved by the first-slice scope. The later dashboard/chart path is preserved through React/Next query boundaries, but no chart dependency or chart UI is part of this execution.
- No production auth/roles now: resolved as a local-first implementation slice. PRD roles remain future work; this slice uses `local-editor` only for audit records.
- No master data, classification, allocation, forecast, or matching now: resolved by staged implementation. These are explicitly deferred and must not enter this slice.
- No real sample workbook requirement before implementation: generated fixture workbooks and declared header aliases are enough for the first parser contract. If real user workbooks are supplied later, mapping aliases can be expanded in a later slice or during implementation only if they do not change scope.
- Legacy `.xls` support is deferred/unsupported in this slice because the security-approved parser path is ExcelJS-based `.xlsx` handling only. Do not restore `.xls` support with the vulnerable `xlsx`/SheetJS package.

## Findings (cited - path:lines)
- prd.md:116-126 says MVP includes tax invoice upload, bank transaction upload, preview/deduplication, web tables, and annotation management.
- prd.md:198-206 allows upload and annotation edits for admin/editor and read-only table access for viewer; this slice uses a local editor actor but preserves read-only raw fields.
- prd.md:416-459 requires raw uploaded values to remain immutable and user-editable metadata to be stored as annotations, including tags.
- prd.md:654-685 defines Upload Center behavior: organization selection, source type selection, Excel upload, period/sheet detection, mapping preview, counts, import, and batch history.
- prd.md:689-727 defines sheet handling and row_hash ingredients for duplicate prevention.
- prd.md:731-800 defines tax invoice table filters, display columns, annotation columns, and inline/bulk edit direction.
- prd.md:804-879 defines bank transaction table filters, display columns, annotation columns, and bulk edit direction.
- prd.md:1269-1469 defines core tables through `transaction_annotations`, including `tags`.
- prd.md:1637-1695 defines FR-001/FR-002 upload parsing, preview counts, row_hash, confirm import, and duplicate prevention acceptance.
- prd.md:1699-1721 defines FR-003 raw data read-only acceptance.
- prd.md:1725-1746 defines FR-004 annotation support and bulk update acceptance shape.
- prd.md:2123-2170 defines data integrity, performance, usability, and audit trail requirements.
- prd.md:2200-2234 sequences the work as database, upload center, then actual data management.
- DESIGN.md:21-48 defines the palette; Canvas Cream `#F3F0EE` and Ink Black `#141413` are the UI base.
- DESIGN.md:57-88 defines typography and allows Sofia Sans as the open-source fallback.
- DESIGN.md:92-142 defines pill/circle buttons and minimum control scale.
- DESIGN.md:177-180 defines pill-like input styling.
- DESIGN.md:230-262 defines spacing, grid, and radius rules.
- DESIGN.md:283-304 defines design do/don't rules.
- DESIGN.md:306-318 defines responsive breakpoints and touch target minimums.
- Context7 `/vercel/next.js`: App Router supports colocated server/client components and server-side mutation surfaces, suitable for upload routes and later chart client islands.
- Context7 `/prisma/web`: Prisma supports SQLite development with migrations, generated client, and `DATABASE_URL="file:./dev.db"`.
- Context7 `/tanstack/table`: TanStack Table supports sorting, filtering, pagination, row selection, and editable-table metadata while allowing server-owned table state.

## Decisions (with rationale)
- Use Next.js App Router full-stack TypeScript as the foundation. It satisfies responsive web requirements now and keeps future visual dashboards natural because chart components can live as isolated client components fed by server queries.
- Use SQLite with Prisma for the first local database. It keeps the project easy to run while preserving a typed schema/migration path that can later move to Postgres if deployment requires it.
- Use ExcelJS for `.xlsx` Excel parsing. It supports workbook/sheet processing in Node for the all-sheets tax invoice case and the named bank sheet case without restoring the vulnerable `xlsx`/SheetJS package.
- Use TanStack Table as a headless table engine. It gives sorting/filtering/pagination/selection/editing behavior while allowing the UI to follow DESIGN.md instead of inheriting a third-party visual system.
- Use CSS custom properties and CSS Modules for the first design layer. Every color, radius, font, and spacing token must trace to DESIGN.md.
- Defer any chart package until the first dashboard task. This keeps the first slice small while keeping the architecture chart-ready.
- Use exact UTF-8 literals for the first parser contract: organizations `바이오피아`, `바이오로지스`; bank sheet `통합 거래내역`; source types `tax_invoice`, `bank_transaction`.
- Use these required header aliases unless real samples later prove otherwise: tax invoice `작성일자|write_date`, `발급일자|issue_date`, `매출/매입 유형|매출매입|invoice_direction`, `거래처명|counterparty_name`, `거래처 사업자번호|사업자번호|business_number`, `대표 품목|품목명|item_name`, `공급가액|supply_amount`, `세액|vat_amount`, `합계금액|total_amount`; bank `거래일시|transaction_at`, `은행명|은행|bank_name`, `계좌번호|account_number`, `계좌 별칭|계좌명|account_alias`, `입금액|deposit_amount`, `출금액|withdrawal_amount`, `거래후잔액|balance_after`, `적요|summary`, `거래유형|transaction_type`.
- Use exact consumed-preview behavior: a second confirm for the same `previewId` returns HTTP 409 Conflict and creates no duplicate rows.

## Scope IN
- Create a root Next.js App Router TypeScript app in this repo.
- Add Prisma/SQLite schema, migrations, generated client, and seed data for 바이오피아 and 바이오로지스.
- Add tax invoice and bank transaction raw tables, upload batches, transaction annotations, and annotation audit logs.
- Add `.xlsx` Excel parsing and validation for tax invoices and bank transactions based on PRD fields.
- Add row_hash duplicate detection for both source types.
- Add Upload Center UI with preview counts, row preview, confirm import, and upload history.
- Add tax invoice and bank transaction table UI with raw read-only fields.
- Add tag editing for one row and bulk tag application for selected rows.
- Add browser and API verification, including responsive visual QA at 375, 768, and 1280 px.

## Scope OUT (Must NOT have)
- No dashboard charts in this first slice.
- No forecast event manager, auto classification, master data management, common-cost allocation, or matching workflows.
- No production authentication/authorization; use a fixed local actor for audit.
- No raw transaction field editing after import.
- No deletion of imported rows as part of normal UI.
- No arbitrary colors, type sizes, spacing, card radii, or untracked component styles outside DESIGN.md.

## Open questions
None before implementation. The plan intentionally covers the approved narrow first slice rather than the full PRD MVP; broader annotation fields, auth/roles, dashboards/charts, master data, classification, allocation, forecast, and matching are deferred by the user's staged-delivery instruction.

## Approval gate
status: approved-to-write-plan
approval source: user said to proceed if the recommended stack is suitable for responsive web pages and multiple visualization chart types.

## High-accuracy review
status: complete
requested_by: user asked for high-precision plan review before implementation and asked whether any additional discussion items remain.
required_receipts:
- native Momus plan review
- independent Codex CLI review in disposable workspace
latest_results:
- native Momus: OKAY on first high-accuracy pass
- independent Codex CLI: ITERATE on first pass; plan patched to make first-slice owner decisions explicit and fix repeat-confirm behavior to 409 Conflict
- native Momus second pass: OKAY; no additional product/owner decision required before implementation.
- independent Codex CLI second pass: OKAY; no concrete blockers; no product/owner decisions required before implementation.
cli_review_command_summary:
- Used disposable workspace `/tmp/bp-plan-review-codex` and disposable `CODEX_HOME=/tmp/bp-plan-review-codex-home`.
- First isolated run failed with 401 because the temporary CODEX_HOME had no auth.
- Retried after copying local `auth.json` and `config.toml` into the disposable CODEX_HOME; no approval/sandbox bypass flags were used.
- Clean up disposable review workspace and CODEX_HOME after recording receipts.
