Global Review Rerun Lane 1 - Goal & Constraint Verification
Workspace: D:\vibecoding\BPgroupAccountManage_v01
Plan: .omo/plans/bp-excel-upload-annotations.md
Report path: .omo/evidence/global-review-rerun-goal-gate-review.md
Date: 2026-07-03

verdict: PASS
recommendation: APPROVE
confidence: 0.90

blockers:
- None.

originalIntent:
- Deliver the approved first slice only: a local Next.js/TypeScript + Prisma SQLite app where a local editor can upload tax invoice and bank transaction Excel workbooks, preview new/duplicate/error rows, confirm imports from server-side preview artifacts, browse read-only raw transaction tables, edit/bulk-apply tags only, and get audit records.
- Keep deferred PRD areas out of scope: dashboards/charts, auth/roles/sessions, forecast, classification, master data, matching, non-tag annotation editing, and raw transaction mutation.
- Rerun lane 1 after fixes, especially checking ExcelJS replacement, .xlsx-only upload behavior, previewId safety, Korean headers, absolute SQLite URL handling, and deterministic DB cleanup.

desiredOutcome:
- The shipped artifact still achieves the first upload/table/tag slice through the browser and API, with documented/visible .xlsx-only support, safe previewId handling, deterministic local DB behavior, and no scope drift into deferred features.

userOutcomeReview:
- PASS. Current implementation still achieves the approved first slice.
- The literal plan text says Upload Center should accept an `.xlsx`/`.xls` file, and Todo 1 originally named `xlsx` as the parser dependency. Current implementation intentionally rejects `.xls` and supports `.xlsx` only. I do not treat this as a blocking scope miss because the prior security lane found direct `xlsx@0.18.5` high advisories on the untrusted upload path with no fix available, the fix replaced it with `exceljs@4.4.0`, and the app now makes the narrowed contract visible at both surfaces: the file input is `accept=".xlsx"` and the API returns `Only .xlsx Excel workbooks are supported.` before parsing. There is also regression coverage proving legacy `.xls` rejection creates no batch/import. This is a security-driven correction to the plan's dependency/file-format assumption, not a silent omission of the upload feature.
- Korean header aliases are fixed in parser code and the plan now lists the real Korean aliases; parser tests and the unicode scan cover Korean, alternate Korean, and canonical English headers.
- `previewId` is parsed as a UUID at the schema boundary and again in preview-store path builders before artifact, consumed-marker, or lock path construction. The adversarial previewId tests cover traversal/separator/non-UUID values and confirm no sibling `.data/x.*` files are created.
- SQLite database URL handling now resolves relative `file:` URLs to an absolute project-root path before constructing the Prisma better-sqlite3 adapter. Full-flow cleanup also scopes fixture removal by the stable Task 8 id or unique name and removes preview artifacts.
- Must NOT guardrails still hold: no app chart dependency/source import, no auth/session/login, no raw tax/bank mutation under production `src`, no non-tag write route, no Tailwind/localStorage/Streamlit persistence, and design token checks pass.

Must Have / Must NOT decision:
- ACHIEVED: Next.js App Router TypeScript app, Prisma SQLite schema/tables, upload preview/confirm APIs, transaction read APIs/UI, tag-only annotation editing, audit logs, duplicate prevention, and responsive browser evidence are present.
- ACHIEVED: Excel parsing uses `exceljs`; `npm.cmd ls xlsx exceljs` lists only `exceljs@4.4.0`; direct SheetJS/xlsx import/dependency scan has no matches.
- ACCEPTED CORRECTION: `.xls` support from the plan is removed. Reason: preserving `.xls` would require retaining/replacing a high-risk legacy parsing path outside the approved first-slice risk budget. Current UI/API/test/evidence document `.xlsx` only.
- ACHIEVED: raw transaction fields remain read-only and production source exposes no raw update/upsert/delete path for tax invoices or bank transactions.
- ACHIEVED: broader annotation fields may exist in schema/read models for future compatibility, but only `/api/annotations/tags` and `/api/annotations/tags/bulk` expose writes.

Slop / programming review:
- Consulted `omo:remove-ai-slops` and `omo:programming` SKILL.md files, plus the TypeScript programming reference before approval.
- Direct slop/overfit pass found no blocking slop in the diff/current source/tests: no authored `as any`, `: any`, `Promise<any>`, `@ts-ignore`, `@ts-expect-error`, `ts-nocheck`, `eslint-disable`, skipped/focused tests, unnecessary production extraction, or oversized authored TS/TSX/MJS files over 250 pure LOC.
- The `.xls` rejection test is not a tautological deletion-only test: it locks a security boundary, asserts the API rejects before parsing, and asserts no upload batch/import is created.
- Existing code-review coverage is present and supported by direct inspection: `.omo/evidence/task-8-code-review.md` explicitly covers programming criteria, remove-ai-slops categories, overfit risk, exact evidence, LOC, lint, and typecheck; `.omo/evidence/task-8-reverify-gate-review.md` repeats the slop/programming review for the repaired Todo 8 scope.

Commands run in this rerun:
- `npm.cmd ls xlsx exceljs` -> exit 0, lists `exceljs@4.4.0` only.
- `npm.cmd run test -- tests/uploads/parsers.test.ts tests/api/uploads.test.ts tests/api/upload-preview-id-safety.test.ts tests/db/database-url.test.ts --run` -> exit 0, 4 files / 27 tests passed.
- `npm.cmd run test -- --run` -> exit 0, 9 files / 43 tests passed.
- `npm.cmd run typecheck` -> exit 0.
- `npm.cmd run lint` -> exit 0, with one non-blocking TanStack Table / React Compiler warning at `src/features/transactions/transactions-table.tsx:98`.
- `node scripts/qa/check-design-tokens.mjs` -> exit 0.
- `npm.cmd audit --audit-level=high --omit=dev` -> exit 0; remaining advisories are moderate.
- `rg -n -e 'from "xlsx"' -e 'require\("xlsx"\)' -e 'XLSX' -e '"xlsx":' src tests scripts package.json package-lock.json --glob '!src/generated/**'` -> exit 1 / no matches.
- Raw mutation scan over `src tests scripts` -> production `src` has no tax/bank raw update/upsert/delete; matches are test/QA cleanup only.
- Scope scans for chart/auth/session/login/Tailwind/localStorage/sessionStorage/Streamlit -> no production app matches except README's allowed Prisma Studio transitive `chart.js` note.
- Pure LOC scan over authored `src`, `tests`, and `scripts` excluding generated Prisma -> no TS/TSX/MJS file over 250 pure LOC; largest are two QA scripts at exactly 250 and parser tests at 247.

checkedArtifactPaths:
- .omo/plans/bp-excel-upload-annotations.md
- .omo/evidence/global-code-quality-fix-doneclaim.txt
- .omo/evidence/global-context-fix-doneclaim.txt
- .omo/evidence/global-qa-fix-doneclaim.txt
- .omo/evidence/global-security-fix-doneclaim.txt
- .omo/evidence/global-review-goal.txt
- .omo/evidence/global-review-code-quality.txt
- .omo/evidence/global-review-qa.txt
- .omo/evidence/global-review-security.txt
- .omo/evidence/global-review-context.txt
- .omo/evidence/final-plan-compliance-rerun.txt
- .omo/evidence/final-code-quality-rerun.txt
- .omo/evidence/global-security-fix/post-audit-high-omit-dev.txt
- .omo/evidence/global-qa-fix/full-flow-final-playwright.txt
- .omo/evidence/global-qa-fix/db-cleanup-verify-final.txt
- .omo/evidence/global-qa-fix/preview-artifacts-final.txt
- .omo/evidence/global-context-unicode-scan.txt
- .omo/evidence/task-8-code-review.md
- .omo/evidence/task-8-reverify-gate-review.md
- package.json
- package-lock.json
- README.md
- src/app/api/uploads/preview/route.ts
- src/app/api/uploads/confirm/route.ts
- src/features/uploads/upload-schemas.ts
- src/features/uploads/preview-store.ts
- src/features/uploads/upload-preview-service.ts
- src/features/uploads/upload-confirm-service.ts
- src/features/uploads/parse-workbook.ts
- src/features/uploads/parse-tax-invoices.ts
- src/features/uploads/parse-bank-transactions.ts
- src/features/uploads/ui/upload-center.tsx
- src/lib/db/database-url.ts
- src/lib/db/prisma.ts
- scripts/qa/full-flow.ts
- tests/api/uploads.test.ts
- tests/api/upload-preview-id-safety.test.ts
- tests/db/database-url.test.ts
- tests/uploads/parsers.test.ts

exactEvidenceGaps:
- No blocking evidence gaps.
- Non-blocking documentation note: README describes "Excel workbooks" generally and does not spell out `.xlsx` only. The upload surface itself does: UI file accept is `.xlsx`, API error states `.xlsx` only, test coverage locks `.xls` rejection, and global-security-fix-doneclaim documents the security-driven removal.
- Non-blocking audit note: `npm audit --audit-level=high --omit=dev` exits 0, but moderate advisories remain for Prisma dev tooling, Next/PostCSS, and ExcelJS's transitive `uuid`.
- Non-blocking lint note: lint exits 0 with one warning for TanStack Table's `useReactTable()` and React Compiler compatibility.

Final Status: PASS
