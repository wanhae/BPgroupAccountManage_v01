# Task 8 Code Review

## Scope

Explicit Todo 8 fixer scope only:

- `scripts/qa/check-design-tokens.mjs`
- `README.md`
- `.omo/evidence/task-8-*` evidence artifacts

No dashboard, chart implementation, dependency install/removal, auth, forecast, classification, master-data, matching, or non-tag editing work was performed.

## Programming Coverage

- Skill: `omo:programming`
- Language gate: project TypeScript reference was loaded because this is a Next/TypeScript workspace; the changed checker is JavaScript `.mjs`, so the shared strict rules were applied directly.
- Escape hatches: PASS. `rg -n "as any|@ts-ignore|@ts-expect-error|\bany\b|catch\s*\{|catch\s*\(" scripts/qa/check-design-tokens.mjs README.md` returned exit 1 with no matches.
- Pure LOC: PASS. `node -e <pure LOC counter>` reported `scripts/qa/check-design-tokens.mjs PURE_LOC=250`, which is at the ceiling and not above it.
- Typecheck: PASS. `npm.cmd run typecheck` exited 0. Artifact: `.omo/evidence/task-8-typecheck.txt`.
- Lint: PASS with warning. `npm.cmd run lint` exited 0 with one existing React Compiler warning for TanStack Table in `src/features/transactions/transactions-table.tsx:98`. Artifact: `.omo/evidence/task-8-lint.txt`.

## Remove-AI-Slops Coverage

- Skill: `omo:remove-ai-slops`
- Scope mode: explicit file list, not branch-wide cleanup.
- Behavior lock: the checker is a CLI QA gate, so the behavior was locked by driving the command surface directly before and after the edit. The prior behavior printed the unsupported claim `no chart packages are installed`; the final behavior distinguishes top-level app dependencies, the npm tree, Prisma Studio transitive `chart.js`, and source imports.
- Deletion ladder: no files, dependencies, or chart/dashboard code needed to be deleted or added. The correct smallest change was to improve the existing checker and clarify README wording.

## Overfit Review

PASS. The fix does not hard-code the current command transcript as the only accepted state. The checker evaluates `package.json`, `package-lock.json`, and source imports on each run, so adding a top-level chart dependency, a runtime/unapproved transitive chart package, or an app source import will fail the gate. The evidence includes both `npm.cmd ls chart.js` and `npm.cmd explain chart.js` to show why the current transitive `chart.js` is allowed instead of hiding it.

### Slop Categories Checked

- Obvious comments: PASS. No decorative or restating comments added.
- Over-defensive code: PASS. No broad catch, empty catch, or defensive suppression added.
- Excessive complexity: PASS. The checker remains single-purpose; helper functions name package-lock inspection, npm-tree classification, source import scanning, and token scanning responsibilities.
- Needless abstraction: PASS. No public abstraction or dependency was introduced; local helper functions keep the standalone checker readable at the 250 LOC ceiling.
- Boundary violations: PASS. The checker reads only `package.json`, `package-lock.json`, and source files from the workspace QA boundary.
- Dead code/debug leftovers: PASS. No debug logging or unreachable branches added.
- Duplication: PASS. Chart package names are centralized in the existing `chartPackages` list and reused for package-lock and import checks.
- Performance equivalence: PASS. Recursive source scan remains bounded by the existing skipped directories and excludes `node_modules`, `.next`, `.omo`, generated Prisma client, reports, and test output.
- Missing tests/evidence: PASS. Required command evidence was captured in `.omo/evidence/task-8-design-token-check.txt`, `.omo/evidence/task-8-chart-tree.txt`, `.omo/evidence/task-8-chart-explain.txt`, `.omo/evidence/task-8-chart-import-scan.txt`, `.omo/evidence/task-8-typecheck.txt`, and `.omo/evidence/task-8-lint.txt`.
- Oversized modules: PASS. Changed checker is exactly 250 pure LOC, not over the hard limit.

## Exact Evidence

| Scenario | Invocation | Binary observable | Captured artifact |
| --- | --- | --- | --- |
| Design-token and chart-readiness checker | `node scripts/qa/check-design-tokens.mjs` | Exit 0; reports no top-level app chart deps, `chart.js` limited to Prisma Studio transitive dev tooling, no app source chart imports, and token checks pass. | `.omo/evidence/task-8-design-token-check.txt` |
| Installed chart tree source | `npm.cmd ls chart.js` | Exit 0; tree shows `prisma@7.8.0 -> @prisma/studio-core@0.27.3 -> chart.js@4.5.1`. | `.omo/evidence/task-8-chart-tree.txt` |
| Installed chart explanation | `npm.cmd explain chart.js` | Exit 0; explanation shows `chart.js` from `@prisma/studio-core`, reached from dev `prisma`. | `.omo/evidence/task-8-chart-explain.txt` |
| App source chart import scan | `rg -n <chart import regex> src tests scripts --glob !src/generated/**` | Exit 1, interpreted as expected no matches; artifact records `NO_MATCHES`. | `.omo/evidence/task-8-chart-import-scan.txt` |
| Project typecheck | `npm.cmd run typecheck` | Exit 0. | `.omo/evidence/task-8-typecheck.txt` |
| Project lint | `npm.cmd run lint` | Exit 0 with one warning and zero errors. | `.omo/evidence/task-8-lint.txt` |

## Review Verdict

PASS. The Todo 8 gate blockers addressed by this fixer are resolved without dependency changes, chart/dashboard implementation, or unrelated file edits. Todo 8 plan checkbox state remains parent responsibility and was intentionally not changed.
